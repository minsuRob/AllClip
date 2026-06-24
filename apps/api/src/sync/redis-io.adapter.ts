import type { INestApplicationContext } from "@nestjs/common";
import { IoAdapter } from "@nestjs/platform-socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { Redis } from "ioredis";
import type { ServerOptions, Server } from "socket.io";

/**
 * Socket.IO adapter backed by Redis pub/sub so realtime clip fan-out works
 * across multiple API instances (horizontal scale). Falls back to the default
 * in-memory adapter when Redis is not configured (see main.ts).
 */
export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor?: ReturnType<typeof createAdapter>;

  constructor(
    app: INestApplicationContext,
    private readonly redisUrl: string,
  ) {
    super(app);
  }

  async connect(): Promise<void> {
    const pub = new Redis(this.redisUrl);
    const sub = pub.duplicate();
    await Promise.all([pub.connect?.(), sub.connect?.()].filter(Boolean)).catch(
      () => undefined,
    );
    this.adapterConstructor = createAdapter(pub, sub);
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server;
    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }
}
