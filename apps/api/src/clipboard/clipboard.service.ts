import { Injectable, NotFoundException } from "@nestjs/common";
import type {
  CipherEnvelope,
  Clip,
  ClipMetadata,
  CreateClip,
  ListClipsQuery,
} from "@allclip/core";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import { SyncGateway } from "../sync/sync.gateway";

type ClipRow = {
  id: string;
  type: Clip["type"];
  envelope: Prisma.JsonValue;
  metadata: Prisma.JsonValue;
  contentHash: string;
  originDeviceId: string;
  createdAt: Date;
};

@Injectable()
export class ClipboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly sync: SyncGateway,
  ) {}

  /** Create an encrypted clip, deduping identical content per user. */
  async create(
    userId: string,
    originDeviceId: string,
    dto: CreateClip,
  ): Promise<Clip> {
    let row: ClipRow;
    try {
      row = await this.prisma.clip.create({
        data: {
          userId,
          originDeviceId,
          type: dto.type,
          envelope: dto.envelope as unknown as Prisma.InputJsonValue,
          metadata: dto.metadata as unknown as Prisma.InputJsonValue,
          contentHash: dto.contentHash,
        },
        select: selectClip,
      });
    } catch (err) {
      // Idempotent: identical content already stored → return the existing clip.
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        const existing = await this.prisma.clip.findUniqueOrThrow({
          where: { userId_contentHash: { userId, contentHash: dto.contentHash } },
          select: selectClip,
        });
        return toClip(existing);
      }
      throw err;
    }

    const clip = toClip(row);
    this.sync.emitClipNew(userId, clip, originDeviceId);
    return clip;
  }

  /** Cursor-based incremental pull (clips created after `since`). */
  async list(userId: string, query: ListClipsQuery): Promise<Clip[]> {
    const rows = await this.prisma.clip.findMany({
      where: {
        userId,
        ...(query.since ? { createdAt: { gt: new Date(query.since) } } : {}),
      },
      orderBy: { createdAt: "asc" },
      take: query.limit,
      select: selectClip,
    });
    return rows.map(toClip);
  }

  async delete(userId: string, clipId: string): Promise<void> {
    const clip = await this.prisma.clip.findFirst({
      where: { id: clipId, userId },
      select: { id: true, envelope: true },
    });
    if (!clip) throw new NotFoundException("Clip not found");

    const blobRef = (clip.envelope as CipherEnvelope | null)?.blobRef;
    await this.prisma.clip.delete({ where: { id: clipId } });
    if (blobRef) {
      await this.storage.remove([blobRef]);
      await this.prisma.clipBlob
        .deleteMany({ where: { blobRef } })
        .catch(() => undefined);
    }
    this.sync.emitClipDeleted(userId, clipId);
  }

  /** Issue a signed upload target for an encrypted image/file blob. */
  async createBlobUpload(userId: string) {
    const ticket = await this.storage.createUpload(userId);
    await this.prisma.clipBlob.create({
      data: { userId, blobRef: ticket.blobRef, size: 0, status: "pending" },
    });
    return ticket;
  }

  /** Signed download URL for a clip's blob (ownership enforced). */
  async createBlobDownload(userId: string, clipId: string): Promise<string> {
    const clip = await this.prisma.clip.findFirst({
      where: { id: clipId, userId },
      select: { envelope: true },
    });
    const blobRef = (clip?.envelope as CipherEnvelope | null)?.blobRef;
    if (!clip || !blobRef) throw new NotFoundException("Blob not found");
    return this.storage.createDownloadUrl(blobRef);
  }
}

const selectClip = {
  id: true,
  type: true,
  envelope: true,
  metadata: true,
  contentHash: true,
  originDeviceId: true,
  createdAt: true,
} satisfies Prisma.ClipSelect;

function toClip(row: ClipRow): Clip {
  return {
    id: row.id,
    type: row.type,
    envelope: row.envelope as unknown as CipherEnvelope,
    metadata: row.metadata as unknown as ClipMetadata,
    contentHash: row.contentHash,
    originDeviceId: row.originDeviceId,
    createdAt: row.createdAt.toISOString(),
  };
}
