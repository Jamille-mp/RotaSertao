import { Router } from 'express';
import { z } from 'zod';
import { endpoint } from '../../middlewares/endpoint.js';
import { authorize } from '../../middlewares/auth.js';
import { listDrivers, registerDriver, updateRegistration } from './service.js';

export const registryRoutes = Router();
const admin = authorize('ADMIN');
const date = z.iso.date().transform((value) => new Date(value + 'T00:00:00Z'));
const registerDriverInput = z.strictObject({
  routeId: z.string().trim().min(1).max(100),
  name: z.string().trim().min(2).max(100),
  cpf: z.string().regex(/^\d{11}$/),
  cnh: z.string().regex(/^\d{11}$/),
  cnhExpiresAt: date,
  plate: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}-?\d[A-Z\d]\d{2}$/)
    .transform((value) => value.replace('-', '')),
  model: z.string().trim().min(2).max(50),
  inspectionNumber: z.string().trim().min(1).max(60),
  inspectionExpiresAt: date,
});

registryRoutes.get('/registry', admin, endpoint(listDrivers));
registryRoutes.post(
  '/registry',
  admin,
  endpoint(
    (request) => registerDriver(request.user.sub, registerDriverInput.parse(request.body)),
    201,
  ),
);

registryRoutes.put(
  '/registry/:driverId/vehicles/:vehicleId',
  admin,
  endpoint((request) =>
    updateRegistration(
      request.user.sub,
      request.params.driverId,
      request.params.vehicleId,
      registerDriverInput.parse(request.body),
    ),
  ),
);
