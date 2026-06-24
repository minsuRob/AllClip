import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export type AuditAction =
  | "auth.signup"
  | "auth.login.success"
  | "auth.login.failed"
  | "auth.email.verified"
  | "auth.password.reset"
  | "auth.refresh.reuse"
  | "device.revoked"
  | "clip.created"
  | "clip.deleted";

export interface AuditContext {
  userId?: string;
  deviceId?: string;
  ip?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Append-only audit trail of security-relevant events. Records WHO/WHAT/WHEN —
 * never clip plaintext (the server is zero-knowledge). Failures are swallowed
 * so auditing can never break the primary request path.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(action: AuditAction, ctx: AuditContext = {}): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          action,
          userId: ctx.userId ?? null,
          deviceId: ctx.deviceId ?? null,
          ip: ctx.ip ?? null,
          metadata: (ctx.metadata ?? undefined) as Prisma.InputJsonValue,
        },
      });
    } catch (err) {
      this.logger.warn(`audit write failed (${action}): ${(err as Error).message}`);
    }
  }

  /** Admin: list recent audit events, newest first. */
  list(limit = 100) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }
}
