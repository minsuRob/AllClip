import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { IoAdapter } from "@nestjs/platform-socket.io";
import helmet from "helmet";
import { Logger as PinoLogger } from "nestjs-pino";
import { AppModule } from "./app.module";
import type { Env } from "./config/env";
import { RedisIoAdapter } from "./sync/redis-io.adapter";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(PinoLogger));
  const config = app.get(ConfigService<Env, true>);

  app.use(helmet());

  // Socket.IO: use the Redis-backed adapter when configured (horizontal scale),
  // otherwise the default in-memory adapter.
  const redisUrl = config.get("REDIS_URL", { infer: true });
  if (redisUrl) {
    const redisAdapter = new RedisIoAdapter(app, redisUrl);
    await redisAdapter.connect();
    app.useWebSocketAdapter(redisAdapter);
    new Logger("Bootstrap").log("Socket.IO Redis adapter enabled");
  } else {
    app.useWebSocketAdapter(new IoAdapter(app));
  }

  app.setGlobalPrefix("api");
  app.enableCors({
    origin: config.get("CORS_ORIGINS", { infer: true }),
    credentials: true,
  });
  // Request payloads are validated per-route with ZodValidationPipe against
  // the @allclip/core contracts, so no global class-validator pipe is needed.
  app.enableShutdownHooks();

  const port = config.get("PORT", { infer: true });
  await app.listen(port);
  new Logger("Bootstrap").log(`AllClip API listening on :${port}/api`);
}

void bootstrap();
