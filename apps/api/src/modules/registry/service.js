import { prisma } from '../../lib/prisma.js';
import { audit, requireState, transaction } from '../../lib/operations.js';
import { terminalDate } from '../../domain/terminal-date.js';

export async function listDrivers() {
  const routeFields = { id: true, origin: true, destination: true };
  const [drivers, routes] = await Promise.all([
    prisma.driver.findMany({
      where: { status: 'ACTIVE' },
      include: { vehicles: true, route: { select: routeFields } },
      orderBy: { name: 'asc' },
    }),
    prisma.route.findMany({
      where: { status: 'ACTIVE' },
      select: routeFields,
      orderBy: { destination: 'asc' },
    }),
  ]);
  return { drivers, routes };
}

async function requireActiveRoute(db, id) {
  const route = await db.route.findFirst({ where: { id, status: 'ACTIVE' }, select: { id: true } });
  requireState(route, 'Selecione uma rota ativa.', 'ROUTE_UNAVAILABLE');
}

async function validateUniqueIdentity(db, driver, vehicle, driverId, vehicleId) {
  const conflictingDriver = await db.driver.findFirst({
    where: { id: { not: driverId }, OR: [{ cpf: driver.cpf }, { cnh: driver.cnh }] },
    select: { id: true },
  });
  requireState(!conflictingDriver, 'CPF ou CNH já pertence a outro cadastro.', 'DUPLICATE_DRIVER');
  const plate = vehicle.plate;
  const conflictingVehicle = await db.vehicle.findFirst({
    where: {
      id: { not: vehicleId },
      plate: { in: [plate, plate.slice(0, 3) + '-' + plate.slice(3)] },
    },
    select: { id: true },
  });
  requireState(!conflictingVehicle, 'Placa já cadastrada.', 'DUPLICATE_VEHICLE');
}

function separateFields({ plate, model, inspectionNumber, inspectionExpiresAt, ...driver }) {
  return { driver, vehicle: { plate, model, inspectionNumber, inspectionExpiresAt } };
}

export function registerDriver(actorId, data) {
  return transaction(async (db) => {
    const { driver, vehicle } = separateFields(data);
    await requireActiveRoute(db, driver.routeId);
    await validateUniqueIdentity(db, driver, vehicle);
    const record = await db.driver.create({
      data: { ...driver, vehicles: { create: vehicle } },
    });
    await audit(db, actorId, 'DRIVER_REGISTERED', 'Driver', record.id);
    return { id: record.id };
  });
}

export function updateRegistration(actorId, driverId, vehicleId, data) {
  return transaction(async (db) => {
    const { driver, vehicle } = separateFields(data);
    const link = await db.vehicle.findFirst({
      where: { id: vehicleId, driverId },
      select: { id: true, driver: { select: { routeId: true } } },
    });
    requireState(link, 'O veículo não pertence a este cadastro.', 'INVALID_REGISTRATION');
    await requireActiveRoute(db, driver.routeId);
    if (link.driver.routeId !== driver.routeId) {
      const currentQueue = await db.scaleEntry.findFirst({
        where: {
          vehicle: { driverId },
          OR: [
            { scale: { operationDate: terminalDate(), route: { status: 'ACTIVE' } } },
            { patioStatus: { in: ['BOARDING', 'IN_TRANSIT'] } },
          ],
        },
        select: { id: true },
      });
      requireState(
        !currentQueue,
        'Não altere a rota enquanto o motorista estiver em uma escala de hoje ou em operação.',
        'DRIVER_IN_QUEUE',
      );
    }
    await validateUniqueIdentity(db, driver, vehicle, driverId, vehicleId);
    await db.driver.update({
      where: { id: driverId },
      data: { ...driver, ...(link.driver.routeId !== driver.routeId && { dutyWeekday: null }) },
    });
    await db.vehicle.update({ where: { id: vehicleId }, data: vehicle });
    await audit(db, actorId, 'REGISTRATION_UPDATED', 'Driver', driverId, { vehicleId });
    return { id: driverId };
  });
}
