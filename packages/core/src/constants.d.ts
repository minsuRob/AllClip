/** Clipboard payload kinds shared by all clients. */
export declare const CLIP_TYPES: readonly ["text", "link", "image", "file"];
export type ClipType = (typeof CLIP_TYPES)[number];
/** How a clip reached a device. */
export declare const SYNC_MODES: readonly ["lan", "cloud"];
export type SyncMode = (typeof SYNC_MODES)[number];
/** Platforms a device can run on. */
export declare const DEVICE_PLATFORMS: readonly ["ios", "android", "web", "macos", "windows", "linux"];
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number];
/** Inline ciphertext size cap; larger payloads must go through object storage. */
export declare const MAX_INLINE_CIPHERTEXT_BYTES: number;
/** Hard cap for any single shared blob (image/file). */
export declare const MAX_BLOB_BYTES: number;
/** mDNS service type advertised on the LAN. */
export declare const LAN_SERVICE_TYPE = "allclip";
export declare const LAN_SERVICE_PROTOCOL = "tcp";
//# sourceMappingURL=constants.d.ts.map