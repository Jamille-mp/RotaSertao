import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middlewares/auth.js';
import { accountRoutes } from '../modules/account/routes.js';
import { associationRoutes } from '../modules/association/routes.js';
import { scalesRoutes } from '../modules/scales/routes.js';
import { patioRoutes } from '../modules/patio/routes.js';
import { getPrivacyPolicy, privacyRoutes, requireTerms } from '../modules/account/privacy.js';
import { endpoint } from '../middlewares/endpoint.js';
import { registryRoutes } from '../modules/registry/routes.js';
import { dashboardRoutes } from '../modules/dashboard/routes.js';
import { authRoutes } from './auth-routes.js';

export const apiRoutes = Router();

apiRoutes.get('/health', (_request, response) => {
  response.json({ data: { status: 'ok' }, message: 'RotaSertão API disponível.', error: null });
});
apiRoutes.get('/ready', async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    response.json({ data: { status: 'ready' } });
  } catch {
    response.status(503).json({ data: null, message: 'Banco temporariamente indisponível.' });
  }
});
apiRoutes.use('/auth', authRoutes);
apiRoutes.get('/privacy', endpoint(getPrivacyPolicy));

const authenticated = Router();
authenticated.use(
  authenticate,
  privacyRoutes,
  requireTerms,
  accountRoutes,
  associationRoutes,
  scalesRoutes,
  patioRoutes,
  registryRoutes,
  dashboardRoutes,
);
apiRoutes.use(authenticated);
