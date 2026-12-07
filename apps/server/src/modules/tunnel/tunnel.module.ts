import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TunnelController } from './tunnel.controller';
import { TunnelService } from './tunnel.service';

@Module({
  imports: [AuthModule],
  controllers: [TunnelController],
  providers: [TunnelService]
})
export class TunnelModule {}
