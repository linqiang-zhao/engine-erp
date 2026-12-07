import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { RequestUser } from '../../types/request-user.interface';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestUser =>
    context.switchToHttp().getRequest().user as RequestUser
);
