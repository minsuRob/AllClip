"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlobUploadTicketSchema = exports.ListClipsQuerySchema = exports.ClipSchema = exports.CreateClipSchema = exports.ClipMetadataSchema = exports.ClipTypeSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("./constants");
const crypto_1 = require("./crypto");
exports.ClipTypeSchema = zod_1.z.enum(constants_1.CLIP_TYPES);
/** Non-secret metadata about a clip. Filename/mime are themselves not sensitive
 *  but stay minimal; the actual content is always inside the cipher envelope. */
exports.ClipMetadataSchema = zod_1.z.object({
    /** Plaintext byte size, for UI/quota only. */
    size: zod_1.z.number().int().nonnegative(),
    /** Original filename for `file` clips (optional). */
    filename: zod_1.z.string().max(255).optional(),
    /** MIME type for image/file clips (optional). */
    mimeType: zod_1.z.string().max(255).optional(),
});
/** Client -> server: create an encrypted clip. */
exports.CreateClipSchema = zod_1.z.object({
    type: exports.ClipTypeSchema,
    envelope: crypto_1.CipherEnvelopeSchema,
    metadata: exports.ClipMetadataSchema,
    /** Idempotency / dedup key derived client-side from content hash. */
    contentHash: zod_1.z.string().length(64), // hex sha-256
});
/** Server -> client representation. */
exports.ClipSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    type: exports.ClipTypeSchema,
    envelope: crypto_1.CipherEnvelopeSchema,
    metadata: exports.ClipMetadataSchema,
    contentHash: zod_1.z.string().length(64),
    /** Device that originated the clip. */
    originDeviceId: zod_1.z.string().uuid(),
    createdAt: zod_1.z.string().datetime(),
});
/** Cursor-based incremental pull. */
exports.ListClipsQuerySchema = zod_1.z.object({
    /** Return clips created after this ISO timestamp. */
    since: zod_1.z.string().datetime().optional(),
    limit: zod_1.z.coerce.number().int().min(1).max(200).default(50),
});
/** Pre-signed upload target for an encrypted blob (image/file). */
exports.BlobUploadTicketSchema = zod_1.z.object({
    blobRef: zod_1.z.string(),
    uploadUrl: zod_1.z.string().url(),
    /** Headers the client must send with the PUT. */
    headers: zod_1.z.record(zod_1.z.string()),
    expiresAt: zod_1.z.string().datetime(),
});
//# sourceMappingURL=clip.js.map