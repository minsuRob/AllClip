import { z } from "zod";
import { DEVICE_PLATFORMS } from "./constants";

export const DevicePlatformSchema = z.enum(DEVICE_PLATFORMS);

export const DeviceSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  platform: DevicePlatformSchema,
  /** Last time the device connected (ISO 8601). */
  lastSeenAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type Device = z.infer<typeof DeviceSchema>;

export const RegisterDeviceSchema = z.object({
  name: z.string().min(1).max(120),
  platform: DevicePlatformSchema,
});
export type RegisterDevice = z.infer<typeof RegisterDeviceSchema>;

export const RenameDeviceSchema = z.object({
  name: z.string().min(1).max(120),
});
export type RenameDevice = z.infer<typeof RenameDeviceSchema>;
