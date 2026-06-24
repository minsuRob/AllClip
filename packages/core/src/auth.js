"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthTokensSchema = exports.CompletePasswordResetSchema = exports.RequestPasswordResetSchema = exports.RefreshRequestSchema = exports.VerifyEmailRequestSchema = exports.LoginRequestSchema = exports.SignupRequestSchema = exports.PasswordSchema = exports.EmailSchema = void 0;
const zod_1 = require("zod");
const crypto_1 = require("./crypto");
const device_1 = require("./device");
exports.EmailSchema = zod_1.z.string().email().max(254).toLowerCase();
/** Server-side password policy (this is the login password, NOT the E2E key). */
exports.PasswordSchema = zod_1.z
    .string()
    .min(10, "비밀번호는 최소 10자입니다")
    .max(200);
/**
 * Signup carries the E2E key envelope built client-side: the server stores it
 * verbatim and never learns the password-derived key or the Master Key.
 */
exports.SignupRequestSchema = zod_1.z.object({
    email: exports.EmailSchema,
    password: exports.PasswordSchema,
    displayName: zod_1.z.string().min(1).max(80).optional(),
    keyEnvelope: crypto_1.KeyEnvelopeSchema,
    device: zod_1.z.object({
        name: zod_1.z.string().min(1).max(120),
        platform: device_1.DevicePlatformSchema,
    }),
});
exports.LoginRequestSchema = zod_1.z.object({
    email: exports.EmailSchema,
    password: exports.PasswordSchema,
    device: zod_1.z.object({
        name: zod_1.z.string().min(1).max(120),
        platform: device_1.DevicePlatformSchema,
    }),
});
exports.VerifyEmailRequestSchema = zod_1.z.object({
    token: zod_1.z.string().min(10),
});
exports.RefreshRequestSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(10),
});
exports.RequestPasswordResetSchema = zod_1.z.object({
    email: exports.EmailSchema,
});
/**
 * Completing a reset requires a freshly re-wrapped key envelope, because the
 * password-derived KEK changed. The MK itself is unchanged (recovered via the
 * recovery code), so stored clips need no re-encryption.
 */
exports.CompletePasswordResetSchema = zod_1.z.object({
    token: zod_1.z.string().min(10),
    newPassword: exports.PasswordSchema,
    keyEnvelope: crypto_1.KeyEnvelopeSchema,
});
/** Tokens returned on successful auth. */
exports.AuthTokensSchema = zod_1.z.object({
    accessToken: zod_1.z.string(),
    refreshToken: zod_1.z.string(),
    accessTokenExpiresIn: zod_1.z.number().int(),
});
//# sourceMappingURL=auth.js.map