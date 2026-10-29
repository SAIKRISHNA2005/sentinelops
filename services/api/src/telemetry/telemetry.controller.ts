/**
 * SentinelOps Telemetry Ingestion Controller
 * Traceability: Spec §14, §15, Appendix E.5, Appendix F.1
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { TelemetryService } from './telemetry.service.ts';
import type {
  IngestLogsDto,
  TelemetryAlertDto,
  TelemetryDeploymentDto,
} from '../contracts.ts';

export class TelemetryController {
  private telemetryService: TelemetryService;

  constructor(telemetryService: TelemetryService = new TelemetryService()) {
    this.telemetryService = telemetryService;
  }

  public async handleIngestLogs(
    dto: IngestLogsDto,
    token?: string,
    rawByteLength = 0,
  ) {
    this.telemetryService.validateIngestionToken(token);
    this.telemetryService.checkRateLimit(token || 'anonymous');
    return this.telemetryService.ingestLogs(dto, rawByteLength);
  }

  public async handleIngestAlert(
    dto: TelemetryAlertDto,
    token?: string,
  ) {
    this.telemetryService.validateIngestionToken(token);
    this.telemetryService.checkRateLimit(token || 'anonymous');
    return this.telemetryService.ingestAlert(dto);
  }

  public async handleIngestDeployment(
    dto: TelemetryDeploymentDto,
    token?: string,
  ) {
    this.telemetryService.validateIngestionToken(token);
    this.telemetryService.checkRateLimit(token || 'anonymous');
    return this.telemetryService.ingestDeployment(dto);
  }
}
