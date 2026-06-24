import { z } from "zod";

/** Validated environment. Fails fast at boot if anything required is missing. */
export const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGINS: z
    .string()
    .default("")
    .transform((s) =>
      s
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean),
    ),

  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url().optional(),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL: z.coerce.number().int().positive().default(2592000),

  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().default("AllClip <no-reply@allclip.app>"),
  APP_PUBLIC_URL: z.string().url().default("http://localhost:8081"),

  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  SUPABASE_BLOB_BUCKET: z.string().default("clips"),

  // Optional: when set, Socket.IO uses the Redis adapter for horizontal scaling.
  REDIS_URL: z.string().optional().default(""),

  // Observability + retention.
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
  // Clips older than this are purged by the daily retention job (0 = keep forever).
  RETENTION_DAYS: z.coerce.number().int().nonnegative().default(90),
  // Cap on stored clips per user (oldest beyond this are purged).
  MAX_CLIPS_PER_USER: z.coerce.number().int().positive().default(1000),
});

export type Env = z.infer<typeof EnvSchema>;

/** Used by ConfigModule.forRoot({ validate }). */
export function validateEnv(config: Record<string, unknown>): Env {
  const parsed = EnvSchema.safeParse(config);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  return parsed.data;
}
