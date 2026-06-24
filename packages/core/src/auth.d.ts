import { z } from "zod";
export declare const EmailSchema: z.ZodString;
/** Server-side password policy (this is the login password, NOT the E2E key). */
export declare const PasswordSchema: z.ZodString;
/**
 * Signup carries the E2E key envelope built client-side: the server stores it
 * verbatim and never learns the password-derived key or the Master Key.
 */
export declare const SignupRequestSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
    displayName: z.ZodOptional<z.ZodString>;
    keyEnvelope: z.ZodObject<{
        version: z.ZodLiteral<1>;
        passwordWrap: z.ZodObject<{
            ciphertext: z.ZodString;
            nonce: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            ciphertext: string;
            nonce: string;
        }, {
            ciphertext: string;
            nonce: string;
        }>;
        passwordKdf: z.ZodObject<{
            algorithm: z.ZodLiteral<"argon2id">;
            salt: z.ZodString;
            opsLimit: z.ZodNumber;
            memLimit: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        }, {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        }>;
        recoveryWrap: z.ZodObject<{
            ciphertext: z.ZodString;
            nonce: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            ciphertext: string;
            nonce: string;
        }, {
            ciphertext: string;
            nonce: string;
        }>;
        recoveryKdf: z.ZodObject<{
            algorithm: z.ZodLiteral<"argon2id">;
            salt: z.ZodString;
            opsLimit: z.ZodNumber;
            memLimit: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        }, {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        }>;
    }, "strip", z.ZodTypeAny, {
        version: 1;
        passwordWrap: {
            ciphertext: string;
            nonce: string;
        };
        passwordKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
        recoveryWrap: {
            ciphertext: string;
            nonce: string;
        };
        recoveryKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
    }, {
        version: 1;
        passwordWrap: {
            ciphertext: string;
            nonce: string;
        };
        passwordKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
        recoveryWrap: {
            ciphertext: string;
            nonce: string;
        };
        recoveryKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
    }>;
    device: z.ZodObject<{
        name: z.ZodString;
        platform: z.ZodEnum<["ios", "android", "web", "macos", "windows", "linux"]>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    }, {
        name: string;
        platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    }>;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
    keyEnvelope: {
        version: 1;
        passwordWrap: {
            ciphertext: string;
            nonce: string;
        };
        passwordKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
        recoveryWrap: {
            ciphertext: string;
            nonce: string;
        };
        recoveryKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
    };
    device: {
        name: string;
        platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    };
    displayName?: string | undefined;
}, {
    email: string;
    password: string;
    keyEnvelope: {
        version: 1;
        passwordWrap: {
            ciphertext: string;
            nonce: string;
        };
        passwordKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
        recoveryWrap: {
            ciphertext: string;
            nonce: string;
        };
        recoveryKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
    };
    device: {
        name: string;
        platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    };
    displayName?: string | undefined;
}>;
export type SignupRequest = z.infer<typeof SignupRequestSchema>;
export declare const LoginRequestSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
    device: z.ZodObject<{
        name: z.ZodString;
        platform: z.ZodEnum<["ios", "android", "web", "macos", "windows", "linux"]>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    }, {
        name: string;
        platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    }>;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
    device: {
        name: string;
        platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    };
}, {
    email: string;
    password: string;
    device: {
        name: string;
        platform: "ios" | "android" | "web" | "macos" | "windows" | "linux";
    };
}>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export declare const VerifyEmailRequestSchema: z.ZodObject<{
    token: z.ZodString;
}, "strip", z.ZodTypeAny, {
    token: string;
}, {
    token: string;
}>;
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;
export declare const RefreshRequestSchema: z.ZodObject<{
    refreshToken: z.ZodString;
}, "strip", z.ZodTypeAny, {
    refreshToken: string;
}, {
    refreshToken: string;
}>;
export type RefreshRequest = z.infer<typeof RefreshRequestSchema>;
export declare const RequestPasswordResetSchema: z.ZodObject<{
    email: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
}, {
    email: string;
}>;
export type RequestPasswordReset = z.infer<typeof RequestPasswordResetSchema>;
/**
 * Completing a reset requires a freshly re-wrapped key envelope, because the
 * password-derived KEK changed. The MK itself is unchanged (recovered via the
 * recovery code), so stored clips need no re-encryption.
 */
export declare const CompletePasswordResetSchema: z.ZodObject<{
    token: z.ZodString;
    newPassword: z.ZodString;
    keyEnvelope: z.ZodObject<{
        version: z.ZodLiteral<1>;
        passwordWrap: z.ZodObject<{
            ciphertext: z.ZodString;
            nonce: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            ciphertext: string;
            nonce: string;
        }, {
            ciphertext: string;
            nonce: string;
        }>;
        passwordKdf: z.ZodObject<{
            algorithm: z.ZodLiteral<"argon2id">;
            salt: z.ZodString;
            opsLimit: z.ZodNumber;
            memLimit: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        }, {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        }>;
        recoveryWrap: z.ZodObject<{
            ciphertext: z.ZodString;
            nonce: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            ciphertext: string;
            nonce: string;
        }, {
            ciphertext: string;
            nonce: string;
        }>;
        recoveryKdf: z.ZodObject<{
            algorithm: z.ZodLiteral<"argon2id">;
            salt: z.ZodString;
            opsLimit: z.ZodNumber;
            memLimit: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        }, {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        }>;
    }, "strip", z.ZodTypeAny, {
        version: 1;
        passwordWrap: {
            ciphertext: string;
            nonce: string;
        };
        passwordKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
        recoveryWrap: {
            ciphertext: string;
            nonce: string;
        };
        recoveryKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
    }, {
        version: 1;
        passwordWrap: {
            ciphertext: string;
            nonce: string;
        };
        passwordKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
        recoveryWrap: {
            ciphertext: string;
            nonce: string;
        };
        recoveryKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    keyEnvelope: {
        version: 1;
        passwordWrap: {
            ciphertext: string;
            nonce: string;
        };
        passwordKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
        recoveryWrap: {
            ciphertext: string;
            nonce: string;
        };
        recoveryKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
    };
    token: string;
    newPassword: string;
}, {
    keyEnvelope: {
        version: 1;
        passwordWrap: {
            ciphertext: string;
            nonce: string;
        };
        passwordKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
        recoveryWrap: {
            ciphertext: string;
            nonce: string;
        };
        recoveryKdf: {
            algorithm: "argon2id";
            salt: string;
            opsLimit: number;
            memLimit: number;
        };
    };
    token: string;
    newPassword: string;
}>;
export type CompletePasswordReset = z.infer<typeof CompletePasswordResetSchema>;
/** Tokens returned on successful auth. */
export declare const AuthTokensSchema: z.ZodObject<{
    accessToken: z.ZodString;
    refreshToken: z.ZodString;
    accessTokenExpiresIn: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    refreshToken: string;
    accessToken: string;
    accessTokenExpiresIn: number;
}, {
    refreshToken: string;
    accessToken: string;
    accessTokenExpiresIn: number;
}>;
export type AuthTokens = z.infer<typeof AuthTokensSchema>;
export interface JwtAccessPayload {
    sub: string;
    did: string;
    email: string;
    type: "access";
}
//# sourceMappingURL=auth.d.ts.map