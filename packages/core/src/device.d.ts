import { z } from "zod";
export declare const DevicePlatformSchema: z.ZodEnum<["ios", "android", "web", "macos", "windows", "linux"]>;
export declare const DeviceSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    platform: z.ZodEnum<["ios", "android", "web", "macos", "windows", "linux"]>;
    /** Last time the device connected (ISO 8601). */
    lastSeenAt: z.ZodNullable<z.ZodString>;
    createdAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    name: string;
    platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    lastSeenAt: string | null;
    createdAt: string;
}, {
    id: string;
    name: string;
    platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    lastSeenAt: string | null;
    createdAt: string;
}>;
export type Device = z.infer<typeof DeviceSchema>;
export declare const RegisterDeviceSchema: z.ZodObject<{
    name: z.ZodString;
    platform: z.ZodEnum<["ios", "android", "web", "macos", "windows", "linux"]>;
}, "strip", z.ZodTypeAny, {
    name: string;
    platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
}, {
    name: string;
    platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
}>;
export type RegisterDevice = z.infer<typeof RegisterDeviceSchema>;
export declare const RenameDeviceSchema: z.ZodObject<{
    name: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
}, {
    name: string;
}>;
export type RenameDevice = z.infer<typeof RenameDeviceSchema>;
//# sourceMappingURL=device.d.ts.map