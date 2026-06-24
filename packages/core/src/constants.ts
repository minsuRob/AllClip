/** Clipboard payload kinds shared by all clients. */
export const CLIP_TYPES = ["text", "link", "image", "file"] as const;
export type ClipType = (typeof CLIP_TYPES)[number];

/** How a clip reached a device. */
export const SYNC_MODES = ["lan", "cloud"] as const;
export type SyncMode = (typeof SYNC_MODES)[number];

/** Platforms a device can run on. */
export const DEVICE_PLATFORMS = [
  "ios",
  "android",
  "web",
  "macos",
  "windows",
  "linux",
] as const;
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number];

/** Inline ciphertext size cap; larger payloads must go through object storage. */
export const MAX_INLINE_CIPHERTEXT_BYTES = 32 * 1024; // 32 KiB

/** Hard cap for any single shared blob (image/file). */
export const MAX_BLOB_BYTES = 100 * 1024 * 1024; // 100 MiB

/** mDNS service type advertised on the LAN. */
export const LAN_SERVICE_TYPE = "allclip";
export const LAN_SERVICE_PROTOCOL = "tcp";
