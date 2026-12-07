import { ERROR_MESSAGES, type ErrorCode } from '@erp/shared';

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly httpStatus: number,
    message?: string,
    readonly details?: unknown
  ) {
    super(message ?? ERROR_MESSAGES[code]);
    this.name = 'AppError';
  }
}
