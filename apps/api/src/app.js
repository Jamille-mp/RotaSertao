import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/error-handler.js';
import { apiRoutes } from './routes/index.js';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.WEB_URL }));
app.use(express.json({ limit: '32kb' }));
app.use(morgan(env.NODE_ENV === 'production' ? ':method :status :response-time ms' : 'dev'));
app.use(
  '/api',
  (_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  },
  apiRoutes,
);
app.use(errorHandler);
