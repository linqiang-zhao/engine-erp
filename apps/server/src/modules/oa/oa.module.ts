import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OaController } from './oa.controller';
import { OaService } from './oa.service';

@Module({
  imports: [AuthModule],
  controllers: [OaController],
  providers: [OaService]
})
export class OaModule {}
