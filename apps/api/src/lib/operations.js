import { AppError } from '../domain/errors/app-error.js';
import { prisma } from './prisma.js';

export function requireState(condition, message, code = 'INVALID_STATE') {
  if (!condition) throw new AppError(message, 409, code);
}

export async function transaction(handler) {
  try {
    return await prisma.$transaction(handler, { isolationLevel: 'Serializable' });
  } catch (error) {
    if (error.code === 'P2034' || error.code === 'P2002') {
      throw new AppError(
        'A operação conflitou com outra alteração. Atualize a tela e confira o estado.',
        409,
        'OPERATION_CONFLICT',
      );
    }
    throw error;
  }
}

export const audit = (db, userId, action, entity, entityId, metadata) =>
  db.auditLog.create({ data: { action, entity, entityId, metadata, userId } });
