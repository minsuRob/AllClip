import { z } from "zod";

/**
 * E2E crypto contracts.
 *
 * The server NEVER sees plaintext or the user's Master Key (MK). It only stores
 * opaque ciphertext envelopes and the two wrapped copies of the MK (one wrapped
 * by a password-derived key, one by a recovery-code-derived key).
 *
 * All binary fields are base64 (standard, padded) strings on the wire.
 */

const base64 = z
  .string()
  .regex(/^[A-Za-z0-9+/]*={0,2}$/, "must be base64");

/** Argon2id KDF parameters used to derive a Key-Encryption-Key (KEK). */
export const KdfParamsSchema = z.object({
  algorithm: z.literal("argon2id"),
  /** base64 salt (>= 16 bytes decoded). */
  salt: base64,
  /** libsodium opslimit. */
  opsLimit: z.number().int().positive(),
  /** libsodium memlimit (bytes). */
  memLimit: z.number().int().positive(),
});
export type KdfParams = z.infer<typeof KdfParamsSchema>;

/** A secret (the MK) sealed by a KEK using XChaCha20-Poly1305. */
export const WrappedKeySchema = z.object({
  ciphertext: base64,
  nonce: base64,
});
export type WrappedKey = z.infer<typeof WrappedKeySchema>;

/**
 * Everything the server holds to let any of a user's devices recover the MK.
 * Created client-side at signup; updated on password change / recovery rotation.
 */
export const KeyEnvelopeSchema = z.object({
  version: z.literal(1),
  /** MK wrapped by the password-derived KEK. */
  passwordWrap: WrappedKeySchema,
  passwordKdf: KdfParamsSchema,
  /** MK wrapped by the recovery-code-derived KEK. */
  recoveryWrap: WrappedKeySchema,
  recoveryKdf: KdfParamsSchema,
});
export type KeyEnvelope = z.infer<typeof KeyEnvelopeSchema>;

/**
 * A single encrypted clip payload. `dek` is a per-clip data key wrapped by the
 * MK; `ciphertext` is the content encrypted under that DEK. For large blobs the
 * ciphertext lives in object storage and `blobRef` points to it instead.
 */
export const CipherEnvelopeSchema = z.object({
  version: z.literal(1),
  algorithm: z.literal("xchacha20poly1305"),
  /** Per-clip data key, wrapped by the Master Key. */
  dek: WrappedKeySchema,
  /** Content nonce (for inline ciphertext or the stored blob). */
  nonce: base64,
  /** Inline ciphertext for small payloads (text/link). Mutually exclusive with blobRef. */
  ciphertext: base64.optional(),
  /** Object-storage key for large encrypted blobs (image/file). */
  blobRef: z.string().optional(),
});
export type CipherEnvelope = z.infer<typeof CipherEnvelopeSchema>;
