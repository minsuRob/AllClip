import { Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { AuditService } from "../audit/audit.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { RetentionService } from "../retention/retention.service";

/** Admin-only operational endpoints (audit trail + manual retention run). */
@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin")
export class AdminController {
  constructor(
    private readonly audit: AuditService,
    private readonly retention: RetentionService,
  ) {}

  @Get("audit")
  audit_(@Query("limit") limit?: string) {
    return this.audit.list(limit ? Math.min(Number(limit), 500) : 100);
  }

  @Post("retention/run")
  runRetention() {
    return this.retention.runOnce();
  }
}
