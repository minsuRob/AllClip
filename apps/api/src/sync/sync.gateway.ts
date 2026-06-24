import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import type { Clip, JwtAccessPayload } from "@allclip/core";
import { ServerEvents, SYNC_NAMESPACE } from "@allclip/sync-protocol";
import { Server, Socket } from "socket.io";
import type { Env } from "../config/env";
import { PrismaService } from "../prisma/prisma.service";

const userRoom = (userId: string) => `user:${userId}`;
const deviceRoom = (deviceId: string) => `device:${deviceId}`;

@WebSocketGateway({ namespace: SYNC_NAMESPACE, cors: { origin: true } })
export class SyncGateway implements OnGatewayConnection {
  private readonly logger = new Logger(SyncGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
  ) {}

  /** Authenticate the handshake JWT, then join the user + device rooms. */
  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = client.handshake.auth?.token as string | undefined;
      if (!token) throw new Error("missing token");

      const payload = await this.jwt.verifyAsync<JwtAccessPayload>(token, {
        secret: this.config.get("JWT_ACCESS_SECRET", { infer: true }),
      });
      if (payload.type !== "access") throw new Error("wrong token type");

      // Reject revoked devices.
      const device = await this.prisma.device.findFirst({
        where: { id: payload.did, userId: payload.sub, revokedAt: null },
        select: { id: true },
      });
      if (!device) throw new Error("device revoked");

      client.data.userId = payload.sub;
      client.data.deviceId = payload.did;
      await client.join(userRoom(payload.sub));
      await client.join(deviceRoom(payload.did));
      this.logger.debug(`device ${payload.did} connected`);
    } catch (err) {
      this.logger.warn(`rejected socket: ${(err as Error).message}`);
      client.disconnect(true);
    }
  }

  /** Push a new clip to the user's OTHER devices (not the originator). */
  emitClipNew(userId: string, clip: Clip, originDeviceId: string): void {
    this.server
      .to(userRoom(userId))
      .except(deviceRoom(originDeviceId))
      .emit(ServerEvents.CLIP_NEW, { clip });
  }

  emitClipDeleted(userId: string, clipId: string): void {
    this.server.to(userRoom(userId)).emit(ServerEvents.CLIP_DELETED, { clipId });
  }

  /** Force a revoked device to log out, then drop its sockets. */
  emitDeviceRevoked(deviceId: string): void {
    this.server.to(deviceRoom(deviceId)).emit(ServerEvents.DEVICE_REVOKED, {});
    this.server.in(deviceRoom(deviceId)).disconnectSockets(true);
  }
}
