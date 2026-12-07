import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const connectionString =
  process.env.DATABASE_URL ??
  'postgres://erp:erp_dev_password@localhost:5432/erp_project_management';

export const pool = new Pool({ connectionString });
export const db = drizzle(pool, { schema });
export type Database = typeof db;
export * from './schema';
export { schema };
