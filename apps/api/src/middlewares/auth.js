import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../domain/errors/app-error.js';
import { prisma } from '../lib/prisma.js';

export async function authenticate(request, _response, next) {
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.authorization ?? '')?.[1];
  if (!token) return next(new AppError('Autenticação obrigatória.', 401, 'UNAUTHENTICATED'));
  const invalid = () => new AppError('Sessão inválida ou expirada.', 401, 'INVALID_TOKEN');
  let claims;
  try {
    claims = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next(invalid());
  }
  if (typeof claims.sub !== 'string' || typeof claims.jti !== 'string') return next(invalid());
  try {
    const session = await prisma.authSession.findFirst({
      where: {
        id: claims.jti,
        userId: claims.sub,
        expiresAt: { gt: new Date() },
        user: { status: 'ACTIVE' },
      },
      select: {
        id: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            registration: true,
            role: true,
            status: true,
            activeBooth: true,
            driverId: true,
          },
        },
      },
    });
    if (!session) return next(invalid());
    request.user = { sub: session.user.id, role: session.user.role };
    request.account = session.user;
    request.sessionId = session.id;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function authorize(...roles) {
  return (request, _response, next) => {
    if (!roles.includes(request.user.role)) {
      return next(new AppError('Você não possui permissão para esta ação.', 403, 'FORBIDDEN'));
    }
    return next();
  };
}
