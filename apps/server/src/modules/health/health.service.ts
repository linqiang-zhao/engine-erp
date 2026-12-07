import { Inject, Injectable } from '@nestjs/common';
import { statfs } from 'node:fs/promises';
import { sql } from 'drizzle-orm';
import type { HealthStatus } from '@erp/shared';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';

@Injectable()
export class HealthService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  async check(): Promise<HealthStatus> {
    let database = false;
    try {
      await this.db.execute(sql`select 1`);
      database = true;
    } catch {
      database = false;
    }

    const stats = await statfs('.');
    const diskFreeMb = Math.floor((stats.bavail * stats.bsize) / 1024 / 1024);

    return {
      status: database && diskFreeMb > 512 ? 'healthy' : 'degraded',
      database,
      diskFreeMb,
      checkedAt: new Date()
    };
  }
}
