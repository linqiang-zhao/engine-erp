import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { PERMISSIONS, reportFilterSchema, type ReportFilter } from '@erp/shared';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  @RequirePermissions(PERMISSIONS.REPORT_VIEW)
  summary(@Query(new ZodValidationPipe(reportFilterSchema)) filter: ReportFilter) {
    return this.reportsService.summary(filter);
  }

  @Get('export')
  @RequirePermissions(PERMISSIONS.REPORT_EXPORT)
  async export(
    @Query(new ZodValidationPipe(reportFilterSchema)) filter: ReportFilter,
    @Res() response: Response
  ) {
    const csv = await this.reportsService.exportCsv(filter);
    response
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="report.csv"')
      .send(`\uFEFF${csv}`);
  }
}
