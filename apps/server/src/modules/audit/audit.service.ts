import { Inject, Injectable } from '@nestjs/common';
import { auditLogs } from '@erp/db';
import { desc, eq } from 'drizzle-orm';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';

@Injectable()
export class AuditService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  list(projectId?: string, limit = 100) {
    const query = this.db.select().from(auditLogs).$dynamic();
    if (projectId) query.where(eq(auditLogs.projectId, projectId));
    return query.orderBy(desc(auditLogs.createdAt)).limit(Math.min(limit, 500));
  }
}
