import { Injectable, NotFoundException } from "@nestjs/common";
import type { Device } from "@allclip/core";
import { PrismaService } from "../prisma/prisma.service";
import { SyncGateway } from "../sync/sync.gateway";
import { AuditService } from "../audit/audit.service";

type DeviceRow = {
  id: string;
  name: string;
  platform: Device["platform"];
  lastSeenAt: Date | null;
  createdAt: Date;
};

@Injectable()
export class DevicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sync: SyncGateway,
    private readonly audit: AuditService,
  ) {}

  async list(userId: string): Promise<Device[]> {
    const rows = await this.prisma.device.findMany({
      where: { userId, revokedAt: null },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        platform: true,
        lastSeenAt: true,
        createdAt: true,
      },
    });
    return rows.map(toDevice);
  }

  async rename(userId: string, id: string, name: string): Promise<Device> {
    await this.assertOwned(userId, id);
    const row = await this.prisma.device.update({
      where: { id },
      data: { name },
      select: {
        id: true,
        name: true,
        platform: true,
        lastSeenAt: true,
        createdAt: true,
      },
    });
    return toDevice(row);
  }

  async revoke(userId: string, id: string): Promise<void> {
    await this.assertOwned(userId, id);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.device.update({
        where: { id },
        data: { revokedAt: now },
      }),
      this.prisma.session.updateMany({
        where: { deviceId: id, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
    // Push a realtime logout and drop the device's live sockets.
    this.sync.emitDeviceRevoked(id);
    await this.audit.record("device.revoked", { userId, deviceId: id });
  }

  private async assertOwned(userId: string, id: string): Promise<void> {
    const device = await this.prisma.device.findFirst({
      where: { id, userId, revokedAt: null },
      select: { id: true },
    });
    if (!device) throw new NotFoundException("Device not found");
  }
}

function toDevice(row: DeviceRow): Device {
  return {
    id: row.id,
    name: row.name,
    platform: row.platform,
    lastSeenAt: row.lastSeenAt ? row.lastSeenAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}
