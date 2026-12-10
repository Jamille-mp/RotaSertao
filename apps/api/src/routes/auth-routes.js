import { createHash, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../domain/errors/app-error.js';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middlewares/auth.js';

const minPassword = z
  .string()
  .min(12)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72);
const loginFields = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z
    .string()
    .min(1)
    .max(72)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
});
const emailField = z.object({ email: z.email().max(254) });
const resetFields = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), password: minPassword });
const hash = (value) => createHash('sha256').update(value).digest('hex');
const fallbackHash = bcrypt.hashSync('unused-password-for-constant-cost', 12);
const resetMessage = 'Se houver uma conta ativa com esse e-mail, enviaremos as instruções.';

function read(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) throw new AppError('Confira os dados informados.', 422, 'INVALID_INPUT');
  return result.data;
}

function handle(handler) {
  return async (request, response, next) => {
    try {
      await handler(request, response, next);
    } catch (error) {
      next(error);
    }
  };
}

function limit(scope, max) {
  return handle(async (request, response, next) => {
    const key = hash(scope + ':' + (request.ip ?? 'unknown'));
    const [bucket] = await prisma.$queryRaw`
      INSERT INTO "AuthThrottle" ("key", "count", "expiresAt")
      VALUES (${key}, 1, CURRENT_TIMESTAMP + INTERVAL '15 minutes')
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "AuthThrottle"."expiresAt" <= CURRENT_TIMESTAMP THEN 1
                       ELSE LEAST("AuthThrottle"."count" + 1, ${max + 1}::integer) END,
        "expiresAt" = CASE WHEN "AuthThrottle"."expiresAt" <= CURRENT_TIMESTAMP
                           THEN CURRENT_TIMESTAMP + INTERVAL '15 minutes'
                           ELSE "AuthThrottle"."expiresAt" END
      RETURNING "count", "expiresAt"
    `;
    if (bucket.count > max) {
      response.set(
        'Retry-After',
        String(Math.max(1, Math.ceil((bucket.expiresAt - Date.now()) / 1000))),
      );
      throw new AppError(
        'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
        429,
        'RATE_LIMITED',
      );
    }
    next();
  });
}

function smtpSender() {
  if (!env.SMTP_HOST || !env.SMTP_FROM) return null;
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    requireTLS: env.NODE_ENV === 'production' && env.SMTP_PORT !== 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
  return ({ to, link }) =>
    transport.sendMail({
      from: env.SMTP_FROM,
      to,
      subject: 'Redefinição de senha do RotaSertão',
      text:
        'Use este endereço em até 30 minutos para redefinir sua senha:\n' +
        link +
        '\nSe você não solicitou a alteração, ignore o e-mail.',
    });
}

export function createAuthRoutes({ sendResetEmail = smtpSender() } = {}) {
  const router = Router();

  router.post(
    '/login',
    limit('login', 12),
    handle(async (request, response) => {
      const input = read(loginFields, request.body);
      const user = await prisma.user.findFirst({
        where: {
          OR: [{ email: input.identifier.toLowerCase() }, { registration: input.identifier }],
          status: 'ACTIVE',
        },
      });
      const valid = await bcrypt.compare(input.password, user?.passwordHash ?? fallbackHash);
      if (!user || !valid) throw new AppError('Credenciais inválidas.', 401, 'INVALID_CREDENTIALS');

      const sessionId = randomUUID();
      const token = jwt.sign({ sub: user.id, jti: sessionId }, env.JWT_SECRET, {
        algorithm: 'HS256',
        expiresIn: env.JWT_EXPIRES_IN,
      });
      const expiresAt = new Date(jwt.decode(token).exp * 1000);
      await prisma.$transaction(async (db) => {
        // A concurrent password change and this login must serialize on the user row.
        const stillValid = await db.user.updateMany({
          where: { id: user.id, status: 'ACTIVE', passwordHash: user.passwordHash },
          data: { updatedAt: user.updatedAt },
        });
        if (!stillValid.count)
          throw new AppError('Credenciais inválidas.', 401, 'INVALID_CREDENTIALS');
        await db.authSession.deleteMany({
          where: { userId: user.id, expiresAt: { lte: new Date() } },
        });
        await db.authSession.create({ data: { id: sessionId, userId: user.id, expiresAt } });
      });
      const { id, name, email, registration, role, activeBooth } = user;
      response.json({
        data: { token, user: { id, name, email, registration, role, activeBooth } },
        error: null,
      });
    }),
  );

  router.post(
    '/logout',
    authenticate,
    handle(async (request, response) => {
      await prisma.authSession.deleteMany({
        where: { id: request.sessionId, userId: request.user.sub },
      });
      response.status(204).end();
    }),
  );

  router.post(
    '/forgot-password',
    limit('forgot', 5),
    handle(async (request, response) => {
      const { email } = read(emailField, request.body);
      if (!sendResetEmail)
        throw new AppError('Recuperação por e-mail indisponível.', 503, 'MAIL_UNAVAILABLE');
      response.status(202).json({ data: null, message: resetMessage, error: null });
      try {
        const user = await prisma.user.findFirst({
          where: { email: email.toLowerCase(), status: 'ACTIVE' },
        });
        if (!user) return;
        const raw = randomBytes(32).toString('hex');
        const reset = await prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: hash(raw),
            expiresAt: new Date(Date.now() + 30 * 60000),
          },
        });
        const link = new URL('/redefinir-senha', env.WEB_URL);
        link.hash = 'token=' + raw;
        try {
          await sendResetEmail({ to: user.email, link: link.href });
        } catch {
          await prisma.passwordResetToken.deleteMany({ where: { id: reset.id } });
          console.error('Falha na entrega do e-mail de recuperação.');
        }
      } catch {
        console.error('Falha ao preparar a recuperação de senha.');
      }
    }),
  );

  router.post(
    '/reset-password',
    limit('reset', 10),
    handle(async (request, response) => {
      const { token, password } = read(resetFields, request.body);
      const missing = () =>
        new AppError('Link inválido ou expirado. Solicite um novo.', 422, 'INVALID_RESET');
      const reset = await prisma.passwordResetToken.findFirst({
        where: {
          tokenHash: hash(token),
          usedAt: null,
          expiresAt: { gt: new Date() },
          user: { status: 'ACTIVE' },
        },
        include: { user: { select: { passwordHash: true } } },
      });
      if (!reset) throw missing();
      const passwordHash = await bcrypt.hash(password, 12);
      await prisma.$transaction(async (db) => {
        const changed = await db.user.updateMany({
          where: { id: reset.userId, status: 'ACTIVE', passwordHash: reset.user.passwordHash },
          data: { passwordHash },
        });
        if (!changed.count) throw missing();
        const now = new Date();
        const consumed = await db.passwordResetToken.updateMany({
          where: { id: reset.id, usedAt: null, expiresAt: { gt: now } },
          data: { usedAt: now },
        });
        if (!consumed.count) throw missing();
        await db.passwordResetToken.deleteMany({
          where: { userId: reset.userId, id: { not: reset.id } },
        });
        await db.authSession.deleteMany({ where: { userId: reset.userId } });
        await db.auditLog.create({
          data: {
            action: 'PASSWORD_RESET',
            entity: 'User',
            entityId: reset.userId,
            userId: reset.userId,
          },
        });
      });
      response.status(204).end();
    }),
  );
  return router;
}

export const authRoutes = createAuthRoutes();
