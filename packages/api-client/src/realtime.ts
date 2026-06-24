import type { Clip } from "@allclip/core";
import {
  ServerEvents,
  SYNC_NAMESPACE,
  type ClipDeletedEvent,
  type ClipNewEvent,
} from "@allclip/sync-protocol";
import { io, type Socket } from "socket.io-client";

export interface SyncHandlers {
  onClipNew?: (clip: Clip) => void;
  onClipDeleted?: (clipId: string) => void;
  onDeviceRevoked?: () => void;
  onConnect?: () => void;
  onDisconnect?: (reason: string) => void;
}

/**
 * Open a realtime sync connection. The access token is sent in the handshake;
 * the server pushes clips created on the user's other devices.
 */
export function connectSync(
  baseUrl: string,
  accessToken: string,
  handlers: SyncHandlers,
): Socket {
  const url = baseUrl.replace(/\/$/, "") + SYNC_NAMESPACE;
  const socket = io(url, {
    transports: ["websocket"],
    auth: { token: accessToken },
    autoConnect: true,
  });

  if (handlers.onConnect) socket.on("connect", handlers.onConnect);
  if (handlers.onDisconnect) socket.on("disconnect", handlers.onDisconnect);

  socket.on(ServerEvents.CLIP_NEW, (e: ClipNewEvent) =>
    handlers.onClipNew?.(e.clip),
  );
  socket.on(ServerEvents.CLIP_DELETED, (e: ClipDeletedEvent) =>
    handlers.onClipDeleted?.(e.clipId),
  );
  socket.on(ServerEvents.DEVICE_REVOKED, () => handlers.onDeviceRevoked?.());

  return socket;
}
