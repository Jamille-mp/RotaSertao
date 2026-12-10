import 'dotenv/config';
import { z } from 'zod';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).optional(),
    API_PORT: z.coerce.number().int().positive().default(3333),
    WEB_URL: z.string().url().default('http://localhost:5173'),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(32),
    SMTP_HOST: z.string().min(1).optional(),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_FROM: z.email().optional(),
    SMTP_USER: z.string().min(1).optional(),
    SMTP_PASSWORD: z.string().min(1).optional(),
    JWT_EXPIRES_IN: z.string().default('8h'),
    PRIVACY_CONTROLLER: z.string().trim().min(2).max(160).optional(),
    PRIVACY_CONTACT: z.email().optional(),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === 'production') {
      for (const key of ['PRIVACY_CONTROLLER', 'PRIVACY_CONTACT']) {
        if (!value[key])
          context.addIssue({ code: 'custom', path: [key], message: 'Obrigatório em produção.' });
      }
    }
  });

export const env = schema.parse(process.env);
