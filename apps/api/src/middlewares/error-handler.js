import { AppError } from '../domain/errors/app-error.js';

export function errorHandler(error, _request, response, _next) {
  if (error instanceof AppError) {
    return response.status(error.statusCode).json({
      data: null,
      message: error.message,
      error: { code: error.code, details: error.details ?? null },
    });
  }

  if (['entity.too.large', 'entity.parse.failed'].includes(error?.type)) {
    const limit = error.type === 'entity.too.large';
    return response
      .status(limit ? 413 : 400)
      .json({
        data: null,
        message: limit ? 'Solicitação grande demais.' : 'JSON inválido.',
        error: { code: limit ? 'BODY_TOO_LARGE' : 'INVALID_JSON' },
      });
  }

  if (['P1001', 'P2024', 'P2028'].includes(error?.code)) {
    console.warn('Operação de banco interrompida:', error.code);
    return response.status(503).json({
      data: null,
      message: 'Banco temporariamente ocupado. Atualize os dados antes de tentar novamente.',
      error: { code: 'DATABASE_BUSY', details: null },
    });
  }

  if (process.env.NODE_ENV === 'production') console.error('Falha interna da API.');
  else console.error(error);
  return response.status(500).json({
    data: null,
    message: 'Não foi possível concluir a operação.',
    error: { code: 'INTERNAL_ERROR', details: null },
  });
}
