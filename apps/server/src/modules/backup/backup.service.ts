import { execFile } from 'node:child_process';
import { mkdir, readdir, stat, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { backupRecords } from '@erp/db';
import { desc } from 'drizzle-orm';
import type { BackupRecord } from '@erp/shared';
import { AppError } from '../../common/errors/app-error';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

const execFileAsync = promisify(execFile);
const SAFE_FILE_NAME = /^backup-\d+\.dump$/;

@Injectable()
export class BackupService {
  constructor(
    @Inject(DATABASE) private readonly db: InjectedDatabase,
    private readonly config: ConfigService
  ) {}

  private get backupDir(): string {
    return resolve(this.config.get<string>('backup.dir') ?? './backups');
  }

  async list(): Promise<BackupRecord[]> {
    const rows = await this.db
      .select()
      .from(backupRecords)
      .orderBy(desc(backupRecords.createdAt));
    return rows.map((row) => ({
      id: row.id,
      fileName: row.fileName,
      sizeBytes: row.sizeBytes,
      status: row.status as BackupRecord['status'],
      createdAt: row.createdAt
    }));
  }

  async create(user: RequestUser): Promise<BackupRecord> {
    await mkdir(this.backupDir, { recursive: true });
    const fileName = `backup-${Date.now()}.dump`;
    const filePath = join(this.backupDir, fileName);
    const connectionString =
      process.env.DATABASE_URL ??
      'postgres://erp:erp_dev_password@localhost:5432/erp_project_management';

    try {
      await execFileAsync('pg_dump', [connectionString, '-Fc', '-f', filePath]);
    } catch (error) {
      console.error('备份失败', error);
      throw new AppError('BACKUP_FAILED', 500);
    }

    const fileStat = await stat(filePath);
    const rows = await this.db
      .insert(backupRecords)
      .values({
        fileName,
        sizeBytes: fileStat.size,
        status: 'completed',
        createdBy: user.id
      })
      .returning();

    return {
      id: rows[0].id,
      fileName,
      sizeBytes: fileStat.size,
      status: 'completed',
      createdAt: rows[0].createdAt
    };
  }

  async restore(fileName: string, user: RequestUser): Promise<{ restored: boolean }> {
    if (!SAFE_FILE_NAME.test(fileName)) throw new AppError('VALIDATION_ERROR', 400);
    const filePath = join(this.backupDir, fileName);
    const files = await readdir(this.backupDir);
    if (!files.includes(fileName)) throw new AppError('NOT_FOUND', 404);

    const connectionString =
      process.env.DATABASE_URL ??
      'postgres://erp:erp_dev_password@localhost:5432/erp_project_management';
    await execFileAsync('pg_restore', ['--clean', '--if-exists', '-d', connectionString, filePath]);

    await this.db.insert(backupRecords).values({
      fileName: `${fileName}.restored`,
      sizeBytes: 0,
      status: 'completed',
      createdBy: user.id
    });
    return { restored: true };
  }

  async remove(fileName: string): Promise<{ removed: boolean }> {
    if (!SAFE_FILE_NAME.test(fileName)) throw new AppError('VALIDATION_ERROR', 400);
    await unlink(join(this.backupDir, fileName));
    return { removed: true };
  }
}
