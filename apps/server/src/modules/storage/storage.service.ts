import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { AppError } from '../../common/errors/app-error';

export interface StoredFile {
  fileName: string;
  storagePath: string;
  sizeBytes: number;
}

@Injectable()
export class StorageService {
  private get root(): string {
    return resolve(this.configDir);
  }

  constructor(private readonly config: ConfigService) {}

  private get configDir(): string {
    return this.config.get<string>('storage.dir') ?? './apps/server/uploads';
  }

  async save(
    originalName: string,
    mimeType: string,
    buffer: Buffer
  ): Promise<StoredFile> {
    const maxBytes = this.config.get<number>('storage.maxUploadMb')! * 1024 * 1024;
    if (buffer.byteLength > maxBytes) throw new AppError('VALIDATION_ERROR', 413);

    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileName = `${Date.now()}-${randomUUID()}-${safeName}`;
    const typeFolder = mimeType.startsWith('image/') ? 'images' : 'files';
    const directory = join(this.root, typeFolder);
    await mkdir(directory, { recursive: true });

    const storagePath = join(directory, fileName);
    await writeFile(storagePath, buffer);
    return { fileName, storagePath, sizeBytes: buffer.byteLength };
  }
}
