import { z } from "zod";
import { ClipSchema, DevicePlatformSchema } from "@allclip/core";

/**
 * LAN peer-to-peer protocol. Peers discover each other via mDNS and connect
 * directly over TCP. Frames are newline-delimited JSON. Because all of a user's
 * devices share the same Master Key, clip payloads are the same E2E ciphertext
 * used in the cloud — peers decrypt locally and the LAN path needs no server.
 */
export const LAN_PROTOCOL_VERSION = 1;
export const LAN_SERVICE = "_allclip._tcp";

/**
 * Mutual auth proves both peers belong to the same account without revealing
 * the Master Key: each derives an auth key from the MK and HMACs the peer nonce.
 */
export const LanHelloSchema = z.object({
  type: z.literal("hello"),
  protocolVersion: z.literal(LAN_PROTOCOL_VERSION),
  deviceId: z.string().uuid(),
  displayName: z.string().max(120),
  platform: DevicePlatformSchema,
  /** Random challenge the peer must HMAC to prove account membership. */
  nonce: z.string(),
});

export const LanAuthSchema = z.object({
  type: z.literal("auth"),
  /** base64 HMAC(authKey, peerNonce) — authKey is derived from the shared MK. */
  mac: z.string(),
});

export const LanClipSchema = z.object({
  type: z.literal("clip"),
  clip: ClipSchema,
});

export const LanAckSchema = z.object({
  type: z.literal("ack"),
  clipId: z.string().uuid(),
});

export const LanErrorSchema = z.object({
  type: z.literal("error"),
  message: z.string(),
});

export const LanFrameSchema = z.discriminatedUnion("type", [
  LanHelloSchema,
  LanAuthSchema,
  LanClipSchema,
  LanAckSchema,
  LanErrorSchema,
]);
export type LanFrame = z.infer<typeof LanFrameSchema>;

export function encodeFrame(frame: LanFrame): string {
  return JSON.stringify(frame) + "\n";
}

/** Parse and validate a single decoded line into a LanFrame. */
export function decodeFrame(line: string): LanFrame {
  return LanFrameSchema.parse(JSON.parse(line));
}
