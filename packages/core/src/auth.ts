import { z } from "zod";
import { KeyEnvelopeSchema } from "./crypto";
import { DevicePlatformSchema } from "./device";

export const EmailSchema = z.string().email().max(254).toLowerCase();

/** Server-side password policy (this is the login password, NOT the E2E key). */
export const PasswordSchema = z
  .string()
  .min(10, "비밀번호는 최소 10자입니다")
  .max(200);

/**
 * Signup carries the E2E key envelope built client-side: the server stores it
 * verbatim and never learns the password-derived key or the Master Key.
 */
export const SignupRequestSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  displayName: z.string().min(1).max(80).optional(),
  keyEnvelope: KeyEnvelopeSchema,
  device: z.object({
    name: z.string().min(1).max(120),
    platform: DevicePlatformSchema,
  }),
});
export type SignupRequest = z.infer<typeof SignupRequestSchema>;

export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  device: z.object({
    name: z.string().min(1).max(120),
    platform: DevicePlatformSchema,
  }),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const VerifyEmailRequestSchema = z.object({
  token: z.string().min(10),
});
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;

export const RefreshRequestSchema = z.object({
  refreshToken: z.string().min(10),
});
export type RefreshRequest = z.infer<typeof RefreshRequestSchema>;

export const RequestPasswordResetSchema = z.object({
  email: EmailSchema,
});
export type RequestPasswordReset = z.infer<typeof RequestPasswordResetSchema>;

/**
 * Completing a reset requires a freshly re-wrapped key envelope, because the
 * password-derived KEK changed. The MK itself is unchanged (recovered via the
 * recovery code), so stored clips need no re-encryption.
 */
export const CompletePasswordResetSchema = z.object({
  token: z.string().min(10),
  newPassword: PasswordSchema,
  keyEnvelope: KeyEnvelopeSchema,
});
export type CompletePasswordReset = z.infer<typeof CompletePasswordResetSchema>;

/** Tokens returned on successful auth. */
export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  accessTokenExpiresIn: z.number().int(),
});
export type AuthTokens = z.infer<typeof AuthTokensSchema>;

export interface JwtAccessPayload {
  sub: string; // user id
  did: string; // device id
  email: string;
  type: "access";
}
