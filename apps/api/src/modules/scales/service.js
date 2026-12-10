import { getComplianceIssues } from '../../domain/services/compliance-service.js';
import { drawDailyScale } from '../../domain/services/draw-service.js';
import { prisma } from '../../lib/prisma.js';
import { terminalDate } from '../../domain/terminal-date.js';
import { requireFiscalDuty } from '../../domain/terminal-duty.js';
import { AppError } from '../../domain/errors/app-error.js';
import { scaleInclude } from './scale-view.js';
import { audit, requireState, transaction } from '../../lib/operations.js';

async function scaleScope(db, actor, date) {
  if (actor.role === 'ADMIN') return {};
  const { routeId } = await requireFiscalDuty(db, actor.sub, date);
  return { routeId };
}

export async function listScales(actor) {
  const date = terminalDate();
  const scope = await scaleScope(prisma, actor, date);
  const driverFilter = { status: 'ACTIVE', route: { status: 'ACTIVE' }, ...scope };
  const [routes, vehicles, drivers, scales] = await Promise.all([
    prisma.route.findMany({
      where: { status: 'ACTIVE', id: scope.routeId },
      select: { id: true, origin: true, destination: true },
      orderBy: { destination: 'asc' },
    }),
    prisma.vehicle.findMany({
      where: { driver: driverFilter },
      include: { driver: true },
      orderBy: { plate: 'asc' },
    }),
    prisma.driver.findMany({
      where: driverFilter,
      select: { id: true, name: true, routeId: true },
      orderBy: { name: 'asc' },
    }),
    prisma.dailyScale.findMany({
      where: { operationDate: date, route: { status: 'ACTIVE' }, ...scope },
      include: scaleInclude,
    }),
  ]);
  return {
    routes,
    drivers,
    scales,
    vehicles: vehicles.map((vehicle) => ({
      id: vehicle.id,
      plate: vehicle.plate,
      model: vehicle.model,
      driver: vehicle.driver.name,
      driverId: vehicle.driverId,
      routeId: vehicle.driver.routeId,
      issues: getComplianceIssues(vehicle, date),
    })),
  };
}

export function drawScale(actor, data) {
  return transaction(async (db) => {
    const { routeId, vehicleIds, method = 'DRAW' } = data;
    requireState(
      new Set(vehicleIds).size === vehicleIds.length,
      'A seleção contém veículos repetidos.',
    );
    const operationDate = terminalDate();
    const scope = await scaleScope(db, actor, operationDate);
    if (scope.routeId && scope.routeId !== routeId)
      throw new AppError('A escala pertence a outra rota.', 403, 'ROUTE_OUT_OF_SCOPE');
    const route = await db.route.findFirst({ where: { id: routeId, status: 'ACTIVE' } });
    requireState(route, 'Rota indisponível.');
    const existing = await db.dailyScale.findUnique({
      where: { operationDate_routeId: { operationDate, routeId } },
    });
    requireState(!existing, 'Já existe uma escala para esta rota hoje.');
    const vehicles = await db.vehicle.findMany({
      where: { id: { in: vehicleIds } },
      include: { driver: true },
    });
    requireState(vehicles.length === vehicleIds.length, 'Há veículos que não existem mais.');
    requireState(
      vehicles.every(({ driver }) => driver.routeId === routeId),
      'Só é possível escalar motoristas cadastrados nesta rota.',
      'DRIVER_ROUTE_MISMATCH',
    );
    requireState(
      new Set(vehicles.map((vehicle) => vehicle.driverId)).size === vehicles.length,
      'Selecione apenas um veículo por motorista.',
    );
    const byId = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
    const ordered = vehicleIds.map((id) => byId.get(id));
    const draw = drawDailyScale(ordered, {
      referenceDate: operationDate,
      ...(method === 'MANUAL' ? { nextIndex: (upperBound) => upperBound - 1 } : {}),
    });
    const entries = draw.map(({ position, vehicle }) => ({
      position,
      queuePosition: position,
      vehicleId: vehicle.id,
    }));
    const scale = await db.dailyScale.create({
      data: {
        operationDate,
        routeId,
        createdById: actor.sub,
        drawnAt: method === 'DRAW' ? new Date() : null,
        entries: { create: entries },
      },
      include: scaleInclude,
    });
    await audit(
      db,
      actor.sub,
      method === 'DRAW' ? 'SCALE_DRAWN' : 'SCALE_ORDERED',
      'DailyScale',
      scale.id,
      {
        routeId,
        vehicleIds,
        entries,
      },
    );
    return scale;
  });
}

export function publishScale(actor, scaleId) {
  return transaction(async (db) => {
    const date = terminalDate();
    const scope = await scaleScope(db, actor, date);
    const scale = await db.dailyScale.findFirst({
      where: {
        id: scaleId,
        operationDate: date,
        status: 'DRAFT',
        route: { status: 'ACTIVE' },
        ...scope,
      },
      include: { entries: { include: { vehicle: { include: { driver: true } } } } },
    });
    requireState(scale, 'Escala indisponível para publicação.');
    requireState(
      scale.entries.every(({ vehicle }) => vehicle.driver.routeId === scale.routeId),
      'A escala contém motoristas de outra rota ou sem rota cadastrada.',
      'DRIVER_ROUTE_MISMATCH',
    );
    requireState(
      scale.entries.every(({ vehicle }) => !getComplianceIssues(vehicle, date).length),
      'A escala contém documentação irregular.',
    );
    const fiscal = await db.user.findFirst({
      where: {
        role: 'FISCAL',
        status: 'ACTIVE',
        driver: { routeId: scale.routeId, status: 'ACTIVE', dutyWeekday: date.getUTCDay() },
      },
      select: { id: true },
    });
    requireState(
      fiscal,
      'Defina um fiscal ativo para este dia no rodízio da rota.',
      'NO_ROUTE_DUTY',
    );
    await db.dailyScale.update({
      where: { id: scale.id },
      data: { status: 'PUBLISHED', publishedAt: new Date(), dutyFiscalId: fiscal.id },
    });
    await audit(db, actor.sub, 'SCALE_PUBLISHED', 'DailyScale', scale.id, { fiscalId: fiscal.id });
    return { id: scale.id };
  });
}

export function appendScaleEntries(actor, scaleId, vehicleIds) {
  return transaction(async (db) => {
    const date = terminalDate();
    const scope = await scaleScope(db, actor, date);
    const scale = await db.dailyScale.findFirst({
      where: { id: scaleId, operationDate: date, route: { status: 'ACTIVE' }, ...scope },
      select: {
        id: true,
        routeId: true,
        entries: {
          select: { position: true, queuePosition: true, vehicle: { select: { driverId: true } } },
        },
      },
    });
    requireState(scale, 'A escala de hoje não está disponível nesta rota.');
    requireState(
      new Set(vehicleIds).size === vehicleIds.length,
      'A seleção contém veículos repetidos.',
    );
    requireState(
      scale.entries.length + vehicleIds.length <= 30,
      'A escala comporta até 30 motoristas.',
    );
    const vehicles = await db.vehicle.findMany({
      where: { id: { in: vehicleIds } },
      include: { driver: true },
    });
    requireState(
      vehicles.length === vehicleIds.length &&
        vehicles.every(({ driver }) => driver.routeId === scale.routeId),
      'Os motoristas devem estar cadastrados nesta rota.',
      'DRIVER_ROUTE_MISMATCH',
    );
    requireState(
      vehicles.every((vehicle) => !getComplianceIssues(vehicle, date).length),
      'Corrija a documentação antes de incluir o motorista.',
      'COMPLIANCE_BLOCK',
    );
    const knownDrivers = new Set(scale.entries.map(({ vehicle }) => vehicle.driverId));
    for (const { driverId } of vehicles) {
      requireState(
        !knownDrivers.has(driverId),
        'O motorista já consta nesta escala.',
        'DRIVER_ALREADY_IN_SCALE',
      );
      knownDrivers.add(driverId);
    }
    const position = Math.max(0, ...scale.entries.map((entry) => entry.position));
    const queuePosition = Math.max(0, ...scale.entries.map((entry) => entry.queuePosition));
    const entries = vehicleIds.map((vehicleId, index) => ({
      scaleId: scale.id,
      vehicleId,
      position: position + index + 1,
      queuePosition: queuePosition + index + 1,
    }));
    await db.scaleEntry.createMany({ data: entries });
    await audit(db, actor.sub, 'SCALE_DRIVERS_ADDED', 'DailyScale', scale.id, { entries });
    return { id: scale.id, added: entries.length };
  });
}
