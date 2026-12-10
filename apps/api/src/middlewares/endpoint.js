import { z } from 'zod';
import { AppError } from '../domain/errors/app-error.js';

export function endpoint(handler, status = 200) {
  return async (request, response, next) => {
    try {
      const data = await handler(request);
      response.status(status).json({ data, error: null });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return next(
          new AppError('Confira os dados informados.', 422, 'INVALID_INPUT', error.issues),
        );
      }
      if (['P2002', 'P2034'].includes(error.code)) {
        return next(
          new AppError(
            'O registro já existe ou mudou. Atualize e tente novamente.',
            409,
            'CONFLICT',
          ),
        );
      }
      return next(error);
    }
  };
}
