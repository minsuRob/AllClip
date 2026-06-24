import { z } from "zod";
/** Argon2id KDF parameters used to derive a Key-Encryption-Key (KEK). */
export declare const KdfParamsSchema: z.ZodObject<{
    algorithm: z.ZodLiteral<"argon2id">;
    /** base64 salt (>= 16 bytes decoded). */
    salt: z.ZodString;
    /** libsodium opslimit. */
    opsLimit: z.ZodNumber;
    /** libsodium memlimit (bytes). */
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
export type KdfParams = z.infer<typeof KdfParamsSchema>;
/** A secret (the MK) sealed by a KEK using XChaCha20-Poly1305. */
export declare const WrappedKeySchema: z.ZodObject<{
    ciphertext: z.ZodString;
    nonce: z.ZodString;
}, "strip", z.ZodTypeAny, {
    ciphertext: string;
    nonce: string;
}, {
    ciphertext: string;
    nonce: string;
}>;
export type WrappedKey = z.infer<typeof WrappedKeySchema>;
/**
 * Everything the server holds to let any of a user's devices recover the MK.
 * Created client-side at signup; updated on password change / recovery rotation.
 */
export declare const KeyEnvelopeSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    /** MK wrapped by the password-derived KEK. */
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
        /** base64 salt (>= 16 bytes decoded). */
        salt: z.ZodString;
        /** libsodium opslimit. */
        opsLimit: z.ZodNumber;
        /** libsodium memlimit (bytes). */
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
    /** MK wrapped by the recovery-code-derived KEK. */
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
        /** base64 salt (>= 16 bytes decoded). */
        salt: z.ZodString;
        /** libsodium opslimit. */
        opsLimit: z.ZodNumber;
        /** libsodium memlimit (bytes). */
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
export type KeyEnvelope = z.infer<typeof KeyEnvelopeSchema>;
/**
 * A single encrypted clip payload. `dek` is a per-clip data key wrapped by the
 * MK; `ciphertext` is the content encrypted under that DEK. For large blobs the
 * ciphertext lives in object storage and `blobRef` points to it instead.
 */
export declare const CipherEnvelopeSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    algorithm: z.ZodLiteral<"xchacha20poly1305">;
    /** Per-clip data key, wrapped by the Master Key. */
    dek: z.ZodObject<{
        ciphertext: z.ZodString;
        nonce: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ciphertext: string;
        nonce: string;
    }, {
        ciphertext: string;
        nonce: string;
    }>;
    /** Content nonce (for inline ciphertext or the stored blob). */
    nonce: z.ZodString;
    /** Inline ciphertext for small payloads (text/link). Mutually exclusive with blobRef. */
    ciphertext: z.ZodOptional<z.ZodString>;
    /** Object-storage key for large encrypted blobs (image/file). */
    blobRef: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    algorithm: "xchacha20poly1305";
    nonce: string;
    version: 1;
    dek: {
        ciphertext: string;
        nonce: string;
    };
    ciphertext?: string | undefined;
    blobRef?: string | undefined;
}, {
    algorithm: "xchacha20poly1305";
    nonce: string;
    version: 1;
    dek: {
        ciphertext: string;
        nonce: string;
    };
    ciphertext?: string | undefined;
    blobRef?: string | undefined;
}>;
export type CipherEnvelope = z.infer<typeof CipherEnvelopeSchema>;
//# sourceMappingURL=crypto.d.ts.map