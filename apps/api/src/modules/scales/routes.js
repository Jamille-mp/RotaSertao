import { Router } from 'express';
import { z } from 'zod';
import { endpoint } from '../../middlewares/endpoint.js';
import { authorize } from '../../middlewares/auth.js';
import { listScales, drawScale, publishScale, appendScaleEntries } from './service.js';

export const scalesRoutes = Router();
const operator = authorize('ADMIN', 'FISCAL');
const id = z.string().trim().min(1).max(100);
const entriesInput = z.strictObject({ vehicleIds: z.array(id).min(1).max(30) });
const drawScaleInput = entriesInput.extend({ routeId: id });

scalesRoutes.get(
  '/scales',
  operator,
  endpoint((request) => listScales(request.user)),
);
scalesRoutes.post(
  '/scales/draw',
  operator,
  endpoint((request) => drawScale(request.user, drawScaleInput.parse(request.body)), 201),
);
scalesRoutes.post(
  '/scales/:id/publish',
  operator,
  endpoint((request) => publishScale(request.user, id.parse(request.params.id))),
);

scalesRoutes.post(
  '/scales/queue',
  operator,
  endpoint(
    (request) =>
      drawScale(request.user, { ...drawScaleInput.parse(request.body), method: 'MANUAL' }),
    201,
  ),
);

scalesRoutes.post(
  '/scales/:id/entries',
  operator,
  endpoint(
    (request) =>
      appendScaleEntries(
        request.user,
        id.parse(request.params.id),
        entriesInput.parse(request.body).vehicleIds,
      ),
    201,
  ),
);
