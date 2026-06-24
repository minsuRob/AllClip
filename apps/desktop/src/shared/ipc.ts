import type { Clip } from "@allclip/core";

/** IPC channel names shared between the main process and the preload bridge. */
export const IpcChannels = {
  // renderer -> main
  CLIP_BROADCAST: "clip:broadcast", // user copied something; push to peers/cloud
  WRITE_CLIPBOARD: "clipboard:write", // write a received clip into the OS clipboard
  GET_STATE: "app:getState",
  SET_AUTH: "auth:set", // renderer passes tokens + master key (for LAN auth)
  CLEAR_AUTH: "auth:clear",
  CHECK_UPDATE: "update:check",
  QUIT_AND_INSTALL: "update:quitAndInstall",
  // main -> renderer
  CLIPBOARD_CHANGED: "clipboard:changed", // OS clipboard changed locally
  PEER_CLIP: "peer:clip", // a clip arrived from a LAN peer
  PEERS_CHANGED: "peers:changed",
  UPDATE_STATUS: "update:status",
} as const;

export interface LocalClipboardChange {
  type: "text" | "image";
  text?: string;
  /** data URL for images. */
  dataUrl?: string;
}

export interface DesktopState {
  peerCount: number;
  updateStatus: UpdateStatus;
  version: string;
}

export type UpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "downloaded"
  | "error"
  | "not-available";

/** Auth material handed from the renderer to the main process. The master key
 *  is needed in the main process to authenticate LAN peers (HMAC challenge). */
export interface DesktopAuth {
  accessToken: string;
  refreshToken: string;
  apiBaseUrl: string;
  deviceId: string;
  displayName: string;
  /** base64-encoded 32-byte master key. */
  masterKeyB64: string;
}

/** The API exposed to the renderer via contextBridge (window.allclip). */
export interface AllClipBridge {
  broadcastClip(clip: Clip): Promise<void>;
  writeClipboard(change: LocalClipboardChange): Promise<void>;
  getState(): Promise<DesktopState>;
  setAuth(auth: DesktopAuth): Promise<void>;
  clearAuth(): Promise<void>;
  checkForUpdates(): Promise<void>;
  quitAndInstall(): Promise<void>;
  onClipboardChanged(cb: (c: LocalClipboardChange) => void): () => void;
  onPeerClip(cb: (clip: Clip) => void): () => void;
  onPeersChanged(cb: (count: number) => void): () => void;
  onUpdateStatus(cb: (s: UpdateStatus) => void): () => void;
}
