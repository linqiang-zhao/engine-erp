import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
  NotFoundException
} from '@nestjs/common';
import { ZodError } from 'zod';
import { ERROR_MESSAGES, type ErrorCode } from '@erp/shared';
import { AppError } from '../errors/app-error';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('AllExceptionsFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse();

    if (exception instanceof AppError) {
      response.status(exception.httpStatus).json({
        code: exception.code,
        message: exception.message,
        details: exception.details
      });
      return;
    }

    if (exception instanceof ZodError) {
      response.status(400).json({
        code: 'VALIDATION_ERROR',
        message: ERROR_MESSAGES.VALIDATION_ERROR,
        details: exception.flatten()
      });
      return;
    }

    if (exception instanceof NotFoundException) {
      response.status(404).json({
        code: 'NOT_FOUND',
        message: ERROR_MESSAGES.NOT_FOUND
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code: ErrorCode = status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN';
      response.status(status).json({
        code,
        message: status === 401 ? ERROR_MESSAGES.UNAUTHORIZED : ERROR_MESSAGES.FORBIDDEN
      });
      return;
    }

    this.logger.error('未处理的服务端异常', exception as Error);
    response.status(500).json({
      code: 'INTERNAL_ERROR',
      message: ERROR_MESSAGES.INTERNAL_ERROR
    });
  }
}
