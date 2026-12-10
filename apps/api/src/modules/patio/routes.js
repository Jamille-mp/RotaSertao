import { Router } from 'express';
import { z } from 'zod';
import { authorize } from '../../middlewares/auth.js';
import { endpoint } from '../../middlewares/endpoint.js';
import { listPatio, listTrips, advancePatio, requeuePatio, setPlannedTime } from './service.js';

export const patioRoutes = Router();
const fiscal = authorize('FISCAL');
const queuePosition = z.number().int().positive();
patioRoutes.get(
  '/patio',
  fiscal,
  endpoint((req) => listPatio(req.user.sub)),
);
patioRoutes.get(
  '/patio/:id/trips',
  fiscal,
  endpoint((req) => listTrips(req.user.sub, req.params.id)),
);
patioRoutes.post(
  '/patio/:id/advance',
  fiscal,
  endpoint((req) =>
    advancePatio(
      req.user.sub,
      req.params.id,
      z
        .strictObject({ queuePosition, status: z.enum(['BOARDING', 'IN_TRANSIT', 'COMPLETED']) })
        .parse(req.body),
    ),
  ),
);
patioRoutes.post(
  '/patio/:id/requeue',
  fiscal,
  endpoint((req) =>
    requeuePatio(
      req.user.sub,
      req.params.id,
      z.strictObject({ queuePosition }).parse(req.body).queuePosition,
    ),
  ),
);
patioRoutes.patch(
  '/patio/:id/planned-time',
  fiscal,
  endpoint((req) =>
    setPlannedTime(
      req.user.sub,
      req.params.id,
      z
        .strictObject({
          queuePosition,
          plannedTime: z
            .string()
            .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
            .nullable(),
        })
        .parse(req.body),
    ),
  ),
);
