/**
 * SentinelOps Post-Incident Reports Module
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import { ReportsService } from './reports.service.ts';
import { ReportBuilderService } from './report-builder.service.ts';
import { ReportsController } from './reports.controller.ts';

export class ReportsModule {
  public static readonly providers = [ReportBuilderService, ReportsService];
  public static readonly controllers = [ReportsController];
}

