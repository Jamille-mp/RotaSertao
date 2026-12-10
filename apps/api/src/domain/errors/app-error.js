export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BUSINESS_ERROR', details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
