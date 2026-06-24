import { z } from "zod";
import { ClipSchema } from "@allclip/core";

/** Socket.IO namespace for realtime clipboard sync. */
export const SYNC_NAMESPACE = "/sync";

/** Server -> client events. */
export const ServerEvents = {
  /** A new clip was created on another of the user's devices. */
  CLIP_NEW: "clip:new",
  /** A clip was deleted. */
  CLIP_DELETED: "clip:deleted",
  /** This device was revoked; the client must log out. */
  DEVICE_REVOKED: "device:revoked",
} as const;

/** Client -> server events. */
export const ClientEvents = {
  /** Announce liveness / request a presence update. */
  PING: "ping",
} as const;

export const ClipNewEventSchema = z.object({ clip: ClipSchema });
export type ClipNewEvent = z.infer<typeof ClipNewEventSchema>;

export const ClipDeletedEventSchema = z.object({ clipId: z.string().uuid() });
export type ClipDeletedEvent = z.infer<typeof ClipDeletedEventSchema>;

/** JWT is passed in the socket handshake auth payload. */
export const SyncHandshakeSchema = z.object({
  token: z.string().min(10),
});
export type SyncHandshake = z.infer<typeof SyncHandshakeSchema>;
