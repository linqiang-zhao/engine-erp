import { Global, Module } from '@nestjs/common';
import { DataScopeService } from './services/data-scope.service';
import { RolePermissionService } from './services/role-permission.service';

@Global()
@Module({
  providers: [DataScopeService, RolePermissionService],
  exports: [DataScopeService, RolePermissionService]
})
export class CommonModule {}
