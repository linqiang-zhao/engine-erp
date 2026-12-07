import { resolve } from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './index';

async function run(): Promise<void> {
  const migrationsFolder = resolve(__dirname, '../migrations');
  await migrate(db, { migrationsFolder });
  await pool.end();
  console.info('数据库迁移完成');
}

void run();
