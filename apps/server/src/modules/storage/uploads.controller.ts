import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  uploadAvatarRequestSchema,
  type UploadAvatarRequest,
  type UploadAvatarResponse
} from '@erp/shared';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AppError } from '../../common/errors/app-error';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { StorageService } from './storage.service';

@Controller('uploads')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UploadsController {
  constructor(private readonly storage: StorageService) {}

  @Post('avatar')
  async uploadAvatar(
    @Body(new ZodValidationPipe(uploadAvatarRequestSchema)) body: UploadAvatarRequest
  ): Promise<UploadAvatarResponse> {
    const buffer = Buffer.from(body.contentBase64, 'base64');
    if (!buffer.length) throw new AppError('VALIDATION_ERROR', 400, '头像文件为空');

    const stored = await this.storage.save(body.fileName, body.mimeType, buffer);
    return {
      url: `/uploads/images/${encodeURIComponent(stored.fileName)}`,
      fileName: stored.fileName,
      sizeBytes: stored.sizeBytes
    };
  }
}
