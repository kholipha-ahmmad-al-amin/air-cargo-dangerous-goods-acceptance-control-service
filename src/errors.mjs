export class DomainError extends Error {
  constructor(code, message, status, details = undefined) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}
export const invalidInput = (message, details) => new DomainError('invalid_input', message, 422, details);
export const forbidden = (message) => new DomainError('forbidden', message, 403);
export const notFound = (message) => new DomainError('not_found', message, 404);
export const invalidState = (message) => new DomainError('invalid_state', message, 409);
export const conflict = (message) => new DomainError('conflict', message, 409);
