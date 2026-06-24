import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import type { Env } from "../config/env";

export interface RetentionResult {
  agedClips: number;
  cappedClips: number;
  expiredSessions: number;
  staleTokens: number;
}

/**
 * Enforces data-retention policy: deletes clips older than RETENTION_DAYS,
 * caps clips per user at MAX_CLIPS_PER_USER, and prunes expired sessions and
 * consumed/expired email tokens. Runs daily; also callable on demand.
 */
@Injectable()
export class RetentionService {
  private readonly logger = new Logger(RetentionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
    private readonly storage: StorageService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async scheduled(): Promise<void> {
    const result = await this.runOnce();
    this.logger.log(`retention: ${JSON.stringify(result)}`);
  }

  async runOnce(): Promise<RetentionResult> {
    const retentionDays = this.config.get("RETENTION_DAYS", { infer: true });
    const maxPerUser = this.config.get("MAX_CLIPS_PER_USER", { infer: true });
    const now = Date.now();

    let agedClips = 0;
    if (retentionDays > 0) {
      const cutoff = new Date(now - retentionDays * 86_400_000);
      const old = await this.prisma.clip.findMany({
        where: { createdAt: { lt: cutoff } },
        select: { id: true, envelope: true },
      });
      await this.purgeClips(old);
      agedClips = old.length;
    }

    // Per-user cap: keep the newest `maxPerUser`, purge the rest.
    let cappedClips = 0;
    const counts = await this.prisma.clip.groupBy({
      by: ["userId"],
      _count: { _all: true },
      having: { userId: { _count: { gt: maxPerUser } } },
    });
    for (const { userId } of counts) {
      const excess = await this.prisma.clip.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip: maxPerUser,
        select: { id: true, envelope: true },
      });
      await this.purgeClips(excess);
      cappedClips += excess.length;
    }

    const expiredSessions = await this.prisma.session.deleteMany({
      where: { OR: [{ expiresAt: { lt: new Date(now) } }, { revokedAt: { not: null } }] },
    });
    const staleTokens = await this.prisma.emailToken.deleteMany({
      where: { OR: [{ expiresAt: { lt: new Date(now) } }, { consumedAt: { not: null } }] },
    });

    return {
      agedClips,
      cappedClips,
      expiredSessions: expiredSessions.count,
      staleTokens: staleTokens.count,
    };
  }

  private async purgeClips(
    clips: { id: string; envelope: unknown }[],
  ): Promise<void> {
    if (clips.length === 0) return;
    const blobRefs = clips
      .map((c) => (c.envelope as { blobRef?: string } | null)?.blobRef)
      .filter((r): r is string => Boolean(r));
    await this.prisma.clip.deleteMany({
      where: { id: { in: clips.map((c) => c.id) } },
    });
    if (blobRefs.length) await this.storage.remove(blobRefs);
  }
}
