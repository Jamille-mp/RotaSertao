import { Router } from 'express';
import { z } from 'zod';
import { authorize } from '../../middlewares/auth.js';
import { endpoint } from '../../middlewares/endpoint.js';
import {
  configureAssociation,
  listAssociation,
  receiveContribution,
  recordAssociationExpense,
} from './service.js';

export const associationRoutes = Router();
const admin = authorize('ADMIN');
const month = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/);
associationRoutes.get(
  '/association',
  admin,
  endpoint((req) => listAssociation(month.optional().parse(req.query.month))),
);
associationRoutes.post(
  '/association/policy',
  admin,
  endpoint((req) => configureAssociation(req.user.sub, month.parse(req.body?.month)), 201),
);
associationRoutes.post(
  '/association/contributions',
  admin,
  endpoint((req) => {
    const data = z.strictObject({ driverId: z.string().min(1).max(100), month }).parse(req.body);
    return receiveContribution(req.user.sub, data.driverId, data.month);
  }, 201),
);
associationRoutes.post(
  '/association/expenses',
  admin,
  endpoint(
    (req) =>
      recordAssociationExpense(
        req.user.sub,
        z
          .strictObject({
            month,
            category: z.enum(['FARDAMENTO', 'MANUTENCAO', 'OUTROS']),
            description: z.string().trim().min(3).max(160),
            amountCents: z.number().int().positive().max(99999999),
          })
          .parse(req.body),
      ),
    201,
  ),
);
