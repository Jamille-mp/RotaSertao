import { AppError } from './errors/app-error.js';

export async function requireFiscalDuty(db, actorId, date) {
  const actor = await db.user.findFirst({
    where: {
      id: actorId,
      role: 'FISCAL',
      status: 'ACTIVE',
      driver: { status: 'ACTIVE', dutyWeekday: date.getUTCDay(), route: { status: 'ACTIVE' } },
    },
    select: { name: true, driver: { select: { routeId: true } } },
  });
  if (!actor)
    throw new AppError(
      'A operação da rota é restrita ao fiscal no dia do seu rodízio.',
      403,
      'NOT_ON_DUTY',
    );
  return { name: actor.name, routeId: actor.driver.routeId };
}
