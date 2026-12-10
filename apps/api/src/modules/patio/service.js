import { getComplianceIssues } from '../../domain/services/compliance-service.js';
import { terminalDate } from '../../domain/terminal-date.js';
import { requireFiscalDuty as dutyScope } from '../../domain/terminal-duty.js';
import { audit, requireState, transaction } from '../../lib/operations.js';
import { prisma } from '../../lib/prisma.js';
import { findOverdueDrivers } from '../association/service.js';

const moving = ['BOARDING', 'IN_TRANSIT'];
const tripSummary = {
  id: true,
  sequence: true,
  plannedTime: true,
  departedAt: true,
  returnedAt: true,
};
const routeView = { id: true, origin: true, destination: true };

const queueScope = (routeId) => ({ routeId, status: 'PUBLISHED' });

export async function listPatio(actorId) {
  const date = terminalDate();
  const { routeId, name } = await dutyScope(prisma, actorId, date);
  const scales = await prisma.dailyScale.findMany({
    where: {
      ...queueScope(routeId),
      OR: [{ operationDate: date }, { entries: { some: { patioStatus: { in: moving } } } }],
    },
    orderBy: { operationDate: 'desc' },
    select: {
      id: true,
      operationDate: true,
      route: { select: routeView },
      entries: {
        orderBy: { queuePosition: 'asc' },
        select: {
          id: true,
          patioStatus: true,
          plannedTime: true,
          queuePosition: true,
          vehicle: { include: { driver: true } },
          trips: { orderBy: { sequence: 'desc' }, take: 1, select: tripSummary },
        },
      },
    },
  });
  const overdue = await findOverdueDrivers(
    prisma,
    scales.flatMap(({ entries }) =>
      entries
        .filter(({ patioStatus }) => patioStatus === 'WAITING')
        .map(({ vehicle }) => vehicle.driver),
    ),
    date,
  );
  return scales.map(({ entries, ...scale }) => ({
    ...scale,
    dutyFiscal: { name },
    entries: entries
      .filter(({ patioStatus }) => +scale.operationDate === +date || moving.includes(patioStatus))
      .map(({ vehicle, trips, ...entry }) => ({
        ...entry,
        lastTrip: trips[0] ?? null,
        canRequeue:
          entry.patioStatus === 'COMPLETED' &&
          +scale.operationDate === +date &&
          vehicle.driver.routeId === routeId,
        associationHold: entry.patioStatus === 'WAITING' && overdue.has(vehicle.driverId),
        issues: ['WAITING', 'BOARDING'].includes(entry.patioStatus)
          ? getComplianceIssues(vehicle, date)
          : [],
        vehicle: {
          plate: vehicle.plate,
          model: vehicle.model,
          driver: { name: vehicle.driver.name },
        },
      })),
  }));
}

export async function listTrips(actorId, entryId) {
  const date = terminalDate();
  const { routeId } = await dutyScope(prisma, actorId, date);
  return prisma.trip.findMany({
    where: {
      scaleEntryId: entryId,
      scaleEntry: {
        scale: queueScope(routeId),
        OR: [{ scale: { operationDate: date } }, { patioStatus: { in: moving } }],
      },
    },
    orderBy: { sequence: 'desc' },
    take: 25,
    select: tripSummary,
  });
}

export function advancePatio(actorId, entryId, { status, queuePosition }) {
  return transaction(async (db) => {
    const now = new Date();
    const date = terminalDate(now);
    const { routeId } = await dutyScope(db, actorId, date);
    const previous = { BOARDING: 'WAITING', IN_TRANSIT: 'BOARDING', COMPLETED: 'IN_TRANSIT' };
    const entry = await db.scaleEntry.findFirst({
      where: {
        id: entryId,
        queuePosition,
        patioStatus: previous[status],
        scale: { ...queueScope(routeId), ...(status === 'BOARDING' && { operationDate: date }) },
      },
      include: { vehicle: { include: { driver: true } } },
    });
    requireState(entry, 'A entrada não está disponível na fila sob sua responsabilidade.');
    if (status !== 'COMPLETED') {
      requireState(!getComplianceIssues(entry.vehicle, date).length, 'Documentação irregular.');
      requireState(entry.vehicle.driver.routeId === routeId, 'Motorista vinculado a outra rota.');
      const occupied = await db.scaleEntry.findFirst({
        where: {
          id: { not: entry.id },
          vehicle: { driverId: entry.vehicle.driverId },
          patioStatus: { in: moving },
        },
        select: { id: true },
      });
      requireState(!occupied, 'O motorista já está embarcando ou em viagem.', 'DRIVER_OCCUPIED');
    }
    if (status === 'BOARDING') {
      const earlier = await db.scaleEntry.findMany({
        where: {
          scaleId: entry.scaleId,
          queuePosition: { lt: queuePosition },
          patioStatus: { in: ['WAITING', 'BOARDING'] },
        },
        select: { patioStatus: true, vehicle: { include: { driver: true } } },
      });
      const overdue = await findOverdueDrivers(
        db,
        [entry.vehicle.driver, ...earlier.map(({ vehicle }) => vehicle.driver)],
        date,
      );
      requireState(
        !overdue.has(entry.vehicle.driverId),
        'Há contribuição da associação em atraso.',
        'ASSOCIATION_DUES_OVERDUE',
      );
      requireState(
        !earlier.some(
          ({ patioStatus, vehicle }) =>
            patioStatus === 'BOARDING' ||
            (vehicle.driver.routeId === routeId &&
              !overdue.has(vehicle.driverId) &&
              !getComplianceIssues(vehicle, date).length),
        ),
        'Aguarde a saída dos veículos anteriores.',
      );
    }
    let tripId;
    if (status === 'IN_TRANSIT') {
      const last = await db.trip.findFirst({
        where: { scaleEntryId: entry.id },
        orderBy: { sequence: 'desc' },
        select: { sequence: true },
      });
      ({ id: tripId } = await db.trip.create({
        data: {
          scaleEntryId: entry.id,
          sequence: (last?.sequence ?? 0) + 1,
          departedAt: now,
          feeAmount: 0,
          feeExpected: false,
          plannedTime: entry.plannedTime,
        },
        select: { id: true },
      }));
    }
    if (status === 'COMPLETED') {
      const trip = await db.trip.findFirst({
        where: { scaleEntryId: entry.id, active: true },
        select: { id: true },
      });
      requireState(trip, 'Nenhuma viagem em andamento para este veículo.');
      await db.trip.update({ where: { id: trip.id }, data: { active: false, returnedAt: now } });
      tripId = trip.id;
    }
    await db.scaleEntry.update({ where: { id: entry.id }, data: { patioStatus: status } });
    await audit(db, actorId, 'PATIO_ADVANCED', 'ScaleEntry', entry.id, {
      status,
      queuePosition,
      ...(tripId && { tripId }),
    });
    return { id: entry.id, status, tripId };
  });
}

export function requeuePatio(actorId, entryId, queuePosition) {
  return transaction(async (db) => {
    const date = terminalDate();
    const { routeId } = await dutyScope(db, actorId, date);
    const entry = await db.scaleEntry.findFirst({
      where: {
        id: entryId,
        queuePosition,
        patioStatus: 'COMPLETED',
        scale: { ...queueScope(routeId), operationDate: date },
      },
      include: { vehicle: { include: { driver: true } } },
    });
    requireState(
      entry?.vehicle.driver.routeId === routeId,
      'O veículo não está disponível para voltar à fila de hoje.',
    );
    requireState(!getComplianceIssues(entry.vehicle, date).length, 'Documentação irregular.');
    const tail = await db.scaleEntry.aggregate({
      where: { scaleId: entry.scaleId },
      _max: { queuePosition: true },
    });
    const next = tail._max.queuePosition + 1;
    await db.scaleEntry.update({
      where: { id: entry.id },
      data: { patioStatus: 'WAITING', queuePosition: next, plannedTime: null },
    });
    await audit(db, actorId, 'PATIO_REQUEUED', 'ScaleEntry', entry.id, {
      previousPosition: queuePosition,
      queuePosition: next,
    });
    return { id: entry.id, queuePosition: next };
  });
}

export function setPlannedTime(actorId, entryId, { queuePosition, plannedTime }) {
  return transaction(async (db) => {
    const date = terminalDate();
    const { routeId } = await dutyScope(db, actorId, date);
    const entry = await db.scaleEntry.findFirst({
      where: {
        id: entryId,
        queuePosition,
        patioStatus: { in: ['WAITING', 'BOARDING'] },
        scale: { ...queueScope(routeId), operationDate: date },
      },
      select: { id: true },
    });
    requireState(entry, 'O horário só pode ser ajustado em uma saída da fila de hoje.');
    await db.scaleEntry.update({ where: { id: entry.id }, data: { plannedTime } });
    await audit(db, actorId, 'PATIO_TIME_PLANNED', 'ScaleEntry', entry.id, {
      queuePosition,
      plannedTime,
    });
    return { id: entry.id, plannedTime };
  });
}
