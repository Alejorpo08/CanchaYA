/**
 * Errores HTTP tipados para usar en servicios y controladores.
 */
export class HttpError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.name = 'HttpError';
  }

  static badRequest(message: string, details?: unknown) {
    return new HttpError(400, 'BAD_REQUEST', message, details);
  }
  static unauthorized(message = 'No autenticado') {
    return new HttpError(401, 'UNAUTHORIZED', message);
  }
  static forbidden(message = 'Acceso denegado') {
    return new HttpError(403, 'FORBIDDEN', message);
  }
  static notFound(message = 'Recurso no encontrado') {
    return new HttpError(404, 'NOT_FOUND', message);
  }
  static conflict(message: string) {
    return new HttpError(409, 'CONFLICT', message);
  }
  static locked(message: string) {
    return new HttpError(423, 'LOCKED', message);
  }
  static unprocessable(message: string, details?: unknown) {
    return new HttpError(422, 'UNPROCESSABLE_ENTITY', message, details);
  }
}
