import { getComplianceIssues } from '../../domain/services/compliance-service.js';
import { prisma } from '../../lib/prisma.js';
import { terminalDate } from '../../domain/terminal-date.js';

export async function getDashboard() {
  const date = terminalDate();
  const start = new Date(date.getTime() + 3 * 3600000);
  const period = { gte: start, lt: new Date(start.getTime() + 86400000) };
  const [routes, trips, vehicles, scales] = await Promise.all([
    prisma.route.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        origin: true,
        destination: true,
        drivers: {
          where: {
            status: 'ACTIVE',
            dutyWeekday: date.getUTCDay(),
            fiscal: { role: 'FISCAL', status: 'ACTIVE' },
          },
          select: { name: true },
        },
      },
      orderBy: { destination: 'asc' },
    }),
    prisma.trip.findMany({
      where: { OR: [{ departedAt: period }, { active: true }] },
      select: {
        departedAt: true,
        active: true,
        scaleEntry: { select: { scale: { select: { routeId: true } } } },
      },
    }),
    prisma.vehicle.findMany({
      where: { status: 'ACTIVE', driver: { status: 'ACTIVE', route: { status: 'ACTIVE' } } },
      include: { driver: true },
    }),
    prisma.dailyScale.findMany({
      where: { operationDate: date, route: { status: 'ACTIVE' } },
      select: { routeId: true, status: true },
    }),
  ]);
  const counts = new Map(routes.map(({ id }) => [id, { departures: 0, inTransit: 0 }]));
  for (const trip of trips) {
    const item = counts.get(trip.scaleEntry.scale.routeId);
    if (!item) continue;
    if (trip.departedAt >= period.gte && trip.departedAt < period.lt) item.departures++;
    if (trip.active) item.inTransit++;
  }
  return {
    departures: [...counts.values()].reduce((sum, item) => sum + item.departures, 0),
    inTransit: [...counts.values()].reduce((sum, item) => sum + item.inTransit, 0),
    blocked: new Set(
      vehicles
        .filter((vehicle) => getComplianceIssues(vehicle, date).length)
        .map(({ driverId }) => driverId),
    ).size,
    routes: routes.map(({ drivers, ...route }) => ({
      ...route,
      ...counts.get(route.id),
      fiscal: drivers[0]?.name ?? null,
      scaleStatus: scales.find(({ routeId }) => routeId === route.id)?.status ?? null,
    })),
  };
}
