import { CallHandler, ExecutionContext, Inject, Injectable, NestInterceptor } from '@nestjs/common';
import { auditLogs } from '@erp/db';
import { Observable, tap } from 'rxjs';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as RequestUser | undefined;

    return next.handle().pipe(
      tap(() => {
        if (!user || request.method === 'GET') return;
        void this.db.insert(auditLogs).values({
          actorId: user.id,
          action: `${request.method} ${request.originalUrl}`,
          resourceType: request.originalUrl.split('/')[2] ?? 'unknown',
          metadata: { mode: user.remoteVerified ? 'remote' : 'local' },
          ip: request.ip,
          userAgent: request.headers['user-agent']
        });
      })
    );
  }
}
