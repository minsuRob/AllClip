"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LAN_SERVICE_PROTOCOL = exports.LAN_SERVICE_TYPE = exports.MAX_BLOB_BYTES = exports.MAX_INLINE_CIPHERTEXT_BYTES = exports.DEVICE_PLATFORMS = exports.SYNC_MODES = exports.CLIP_TYPES = void 0;
/** Clipboard payload kinds shared by all clients. */
exports.CLIP_TYPES = ["text", "link", "image", "file"];
/** How a clip reached a device. */
exports.SYNC_MODES = ["lan", "cloud"];
/** Platforms a device can run on. */
exports.DEVICE_PLATFORMS = [
    "ios",
    "android",
    "web",
    "macos",
    "windows",
    "linux",
];
/** Inline ciphertext size cap; larger payloads must go through object storage. */
exports.MAX_INLINE_CIPHERTEXT_BYTES = 32 * 1024; // 32 KiB
/** Hard cap for any single shared blob (image/file). */
exports.MAX_BLOB_BYTES = 100 * 1024 * 1024; // 100 MiB
/** mDNS service type advertised on the LAN. */
exports.LAN_SERVICE_TYPE = "allclip";
exports.LAN_SERVICE_PROTOCOL = "tcp";
//# sourceMappingURL=constants.js.map