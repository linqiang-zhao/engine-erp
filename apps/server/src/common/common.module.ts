import { Global, Module } from '@nestjs/common';
import { RolePermissionService } from './services/role-permission.service';

@Global()
@Module({
  providers: [RolePermissionService],
  exports: [RolePermissionService]
})
export class CommonModule {}
