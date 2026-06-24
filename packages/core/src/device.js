"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RenameDeviceSchema = exports.RegisterDeviceSchema = exports.DeviceSchema = exports.DevicePlatformSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("./constants");
exports.DevicePlatformSchema = zod_1.z.enum(constants_1.DEVICE_PLATFORMS);
exports.DeviceSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    name: zod_1.z.string().min(1).max(120),
    platform: exports.DevicePlatformSchema,
    /** Last time the device connected (ISO 8601). */
    lastSeenAt: zod_1.z.string().datetime().nullable(),
    createdAt: zod_1.z.string().datetime(),
});
exports.RegisterDeviceSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(120),
    platform: exports.DevicePlatformSchema,
});
exports.RenameDeviceSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(120),
});
//# sourceMappingURL=device.js.map