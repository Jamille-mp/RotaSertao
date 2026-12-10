import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { AppError } from '../../domain/errors/app-error.js';
import { terminalDate } from '../../domain/terminal-date.js';
import { audit, requireState, transaction } from '../../lib/operations.js';
import { prisma } from '../../lib/prisma.js';
import { endpoint } from '../../middlewares/endpoint.js';

const policy = {
  version: '2026-12-09',
  controller: env.PRIVACY_CONTROLLER ?? 'Ambiente local de demonstração do RotaSertão',
  contact: env.PRIVACY_CONTACT ?? null,
};

const acceptanceKey = (userId) => ({ userId_version: { userId, version: policy.version } });
export const getPrivacyPolicy = () => policy;

export const privacyRoutes = Router();
privacyRoutes.get(
  '/me',
  endpoint(async ({ account, user }) => {
    const [acceptance, driver] = await Promise.all([
      prisma.termsAcknowledgement.findUnique({
        where: acceptanceKey(user.sub),
        select: { version: true },
      }),
      user.role === 'FISCAL' && account.driverId
        ? prisma.driver.findFirst({
            where: { id: account.driverId, status: 'ACTIVE', route: { status: 'ACTIVE' } },
            select: { dutyWeekday: true, route: { select: { origin: true, destination: true } } },
          })
        : null,
    ]);
    return {
      ...account,
      duty: driver
        ? {
            route: driver.route,
            weekday: driver.dutyWeekday,
            onDuty: driver.dutyWeekday === terminalDate().getUTCDay(),
          }
        : null,
      privacy: { ...policy, accepted: Boolean(acceptance) },
    };
  }),
);
privacyRoutes.post(
  '/me/terms',
  endpoint(async (request) => {
    const { version, accepted } = z
      .strictObject({ version: z.string().max(32), accepted: z.literal(true) })
      .parse(request.body);
    requireState(
      accepted && version === policy.version,
      'Leia a versão atual antes de continuar.',
      'TERMS_VERSION_CHANGED',
    );
    return transaction(async (db) => {
      const where = acceptanceKey(request.user.sub);
      const existing = await db.termsAcknowledgement.findUnique({ where });
      if (existing) return existing;
      const acceptance = await db.termsAcknowledgement.create({ data: where.userId_version });
      await audit(db, request.user.sub, 'TERMS_ACKNOWLEDGED', 'User', request.user.sub, {
        version,
      });
      return acceptance;
    });
  }),
);

export async function requireTerms(request, _response, next) {
  try {
    if (!(await prisma.termsAcknowledgement.findUnique({ where: acceptanceKey(request.user.sub) })))
      return next(
        new AppError('Leia os termos de uso e o aviso de privacidade.', 403, 'TERMS_REQUIRED'),
      );
    return next();
  } catch (error) {
    return next(error);
  }
}
