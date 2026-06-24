"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CipherEnvelopeSchema = exports.KeyEnvelopeSchema = exports.WrappedKeySchema = exports.KdfParamsSchema = void 0;
const zod_1 = require("zod");
/**
 * E2E crypto contracts.
 *
 * The server NEVER sees plaintext or the user's Master Key (MK). It only stores
 * opaque ciphertext envelopes and the two wrapped copies of the MK (one wrapped
 * by a password-derived key, one by a recovery-code-derived key).
 *
 * All binary fields are base64 (standard, padded) strings on the wire.
 */
const base64 = zod_1.z
    .string()
    .regex(/^[A-Za-z0-9+/]*={0,2}$/, "must be base64");
/** Argon2id KDF parameters used to derive a Key-Encryption-Key (KEK). */
exports.KdfParamsSchema = zod_1.z.object({
    algorithm: zod_1.z.literal("argon2id"),
    /** base64 salt (>= 16 bytes decoded). */
    salt: base64,
    /** libsodium opslimit. */
    opsLimit: zod_1.z.number().int().positive(),
    /** libsodium memlimit (bytes). */
    memLimit: zod_1.z.number().int().positive(),
});
/** A secret (the MK) sealed by a KEK using XChaCha20-Poly1305. */
exports.WrappedKeySchema = zod_1.z.object({
    ciphertext: base64,
    nonce: base64,
});
/**
 * Everything the server holds to let any of a user's devices recover the MK.
 * Created client-side at signup; updated on password change / recovery rotation.
 */
exports.KeyEnvelopeSchema = zod_1.z.object({
    version: zod_1.z.literal(1),
    /** MK wrapped by the password-derived KEK. */
    passwordWrap: exports.WrappedKeySchema,
    passwordKdf: exports.KdfParamsSchema,
    /** MK wrapped by the recovery-code-derived KEK. */
    recoveryWrap: exports.WrappedKeySchema,
    recoveryKdf: exports.KdfParamsSchema,
});
/**
 * A single encrypted clip payload. `dek` is a per-clip data key wrapped by the
 * MK; `ciphertext` is the content encrypted under that DEK. For large blobs the
 * ciphertext lives in object storage and `blobRef` points to it instead.
 */
exports.CipherEnvelopeSchema = zod_1.z.object({
    version: zod_1.z.literal(1),
    algorithm: zod_1.z.literal("xchacha20poly1305"),
    /** Per-clip data key, wrapped by the Master Key. */
    dek: exports.WrappedKeySchema,
    /** Content nonce (for inline ciphertext or the stored blob). */
    nonce: base64,
    /** Inline ciphertext for small payloads (text/link). Mutually exclusive with blobRef. */
    ciphertext: base64.optional(),
    /** Object-storage key for large encrypted blobs (image/file). */
    blobRef: zod_1.z.string().optional(),
});
//# sourceMappingURL=crypto.js.map