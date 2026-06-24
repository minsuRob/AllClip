import { createHash, randomBytes } from "node:crypto";

/** Generate a URL-safe opaque token (used for refresh tokens & email links). */
export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Deterministic SHA-256 hash (hex) for storing tokens without the secret. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
