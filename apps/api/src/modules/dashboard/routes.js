import { Router } from 'express';
import { endpoint } from '../../middlewares/endpoint.js';
import { authorize } from '../../middlewares/auth.js';
import { getDashboard } from './service.js';

export const dashboardRoutes = Router();
const admin = authorize('ADMIN');

dashboardRoutes.get('/dashboard', admin, endpoint(getDashboard));
