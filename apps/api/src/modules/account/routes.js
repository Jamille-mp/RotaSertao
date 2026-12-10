import { Router } from 'express';
import { z } from 'zod';
import { endpoint } from '../../middlewares/endpoint.js';
import { authorize } from '../../middlewares/auth.js';
import { changePassword, updateAdminProfile, listTeam, saveFiscal } from './service.js';

export const accountRoutes = Router();
const admin = authorize('ADMIN');
const id = z.string().trim().min(1).max(100);
const password = z
  .string()
  .min(12)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72);
const currentPassword = z.string().min(1).max(72);
const name = z.string().trim().min(2).max(100);
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const fiscalInput = z.strictObject({
  name,
  email,
  dutyWeekday: z.number().int().min(1).max(6).nullable(),
  swapDuty: z.boolean().optional(),
});
const createFiscal = fiscalInput.extend({
  registration: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{3,30}$/),
  password,
  driverId: id,
});

accountRoutes.post(
  '/me/password',
  endpoint((req) =>
    changePassword(
      req.user.sub,
      z
        .strictObject({ currentPassword, password, confirmation: z.string().max(72) })
        .refine((input) => input.password === input.confirmation)
        .parse(req.body),
    ),
  ),
);
accountRoutes.patch(
  '/me',
  admin,
  endpoint((req) =>
    updateAdminProfile(
      req.user.sub,
      z
        .strictObject({ currentPassword, name: name.optional(), email: email.optional() })
        .refine((data) => data.name !== undefined || data.email !== undefined)
        .parse(req.body),
      req.sessionId,
    ),
  ),
);
accountRoutes.get('/staff', admin, endpoint(listTeam));
accountRoutes.post(
  '/staff/fiscals',
  admin,
  endpoint((req) => saveFiscal(req.user.sub, null, createFiscal.parse(req.body)), 201),
);
accountRoutes.patch(
  '/staff/fiscals/:id',
  admin,
  endpoint((req) => saveFiscal(req.user.sub, id.parse(req.params.id), fiscalInput.parse(req.body))),
);
