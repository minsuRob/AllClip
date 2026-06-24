import { z } from "zod";
import { CLIP_TYPES } from "./constants";
import { CipherEnvelopeSchema } from "./crypto";

export const ClipTypeSchema = z.enum(CLIP_TYPES);

/** Non-secret metadata about a clip. Filename/mime are themselves not sensitive
 *  but stay minimal; the actual content is always inside the cipher envelope. */
export const ClipMetadataSchema = z.object({
  /** Plaintext byte size, for UI/quota only. */
  size: z.number().int().nonnegative(),
  /** Original filename for `file` clips (optional). */
  filename: z.string().max(255).optional(),
  /** MIME type for image/file clips (optional). */
  mimeType: z.string().max(255).optional(),
});
export type ClipMetadata = z.infer<typeof ClipMetadataSchema>;

/** Client -> server: create an encrypted clip. */
export const CreateClipSchema = z.object({
  type: ClipTypeSchema,
  envelope: CipherEnvelopeSchema,
  metadata: ClipMetadataSchema,
  /** Idempotency / dedup key derived client-side from content hash. */
  contentHash: z.string().length(64), // hex sha-256
});
export type CreateClip = z.infer<typeof CreateClipSchema>;

/** Server -> client representation. */
export const ClipSchema = z.object({
  id: z.string().uuid(),
  type: ClipTypeSchema,
  envelope: CipherEnvelopeSchema,
  metadata: ClipMetadataSchema,
  contentHash: z.string().length(64),
  /** Device that originated the clip. */
  originDeviceId: z.string().uuid(),
  createdAt: z.string().datetime(),
});
export type Clip = z.infer<typeof ClipSchema>;

/** Cursor-based incremental pull. */
export const ListClipsQuerySchema = z.object({
  /** Return clips created after this ISO timestamp. */
  since: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
export type ListClipsQuery = z.infer<typeof ListClipsQuerySchema>;

/** Pre-signed upload target for an encrypted blob (image/file). */
export const BlobUploadTicketSchema = z.object({
  blobRef: z.string(),
  uploadUrl: z.string().url(),
  /** Headers the client must send with the PUT. */
  headers: z.record(z.string()),
  expiresAt: z.string().datetime(),
});
export type BlobUploadTicket = z.infer<typeof BlobUploadTicketSchema>;
