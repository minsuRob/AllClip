import { z } from "zod";
export declare const ClipTypeSchema: z.ZodEnum<["text", "link", "image", "file"]>;
/** Non-secret metadata about a clip. Filename/mime are themselves not sensitive
 *  but stay minimal; the actual content is always inside the cipher envelope. */
export declare const ClipMetadataSchema: z.ZodObject<{
    /** Plaintext byte size, for UI/quota only. */
    size: z.ZodNumber;
    /** Original filename for `file` clips (optional). */
    filename: z.ZodOptional<z.ZodString>;
    /** MIME type for image/file clips (optional). */
    mimeType: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    size: number;
    filename?: string | undefined;
    mimeType?: string | undefined;
}, {
    size: number;
    filename?: string | undefined;
    mimeType?: string | undefined;
}>;
export type ClipMetadata = z.infer<typeof ClipMetadataSchema>;
/** Client -> server: create an encrypted clip. */
export declare const CreateClipSchema: z.ZodObject<{
    type: z.ZodEnum<["text", "link", "image", "file"]>;
    envelope: z.ZodObject<{
        version: z.ZodLiteral<1>;
        algorithm: z.ZodLiteral<"xchacha20poly1305">;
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
        nonce: z.ZodString;
        ciphertext: z.ZodOptional<z.ZodString>;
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
    metadata: z.ZodObject<{
        /** Plaintext byte size, for UI/quota only. */
        size: z.ZodNumber;
        /** Original filename for `file` clips (optional). */
        filename: z.ZodOptional<z.ZodString>;
        /** MIME type for image/file clips (optional). */
        mimeType: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        size: number;
        filename?: string | undefined;
        mimeType?: string | undefined;
    }, {
        size: number;
        filename?: string | undefined;
        mimeType?: string | undefined;
    }>;
    /** Idempotency / dedup key derived client-side from content hash. */
    contentHash: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "text" | "link" | "image" | "file";
    envelope: {
        algorithm: "xchacha20poly1305";
        nonce: string;
        version: 1;
        dek: {
            ciphertext: string;
            nonce: string;
        };
        ciphertext?: string | undefined;
        blobRef?: string | undefined;
    };
    metadata: {
        size: number;
        filename?: string | undefined;
        mimeType?: string | undefined;
    };
    contentHash: string;
}, {
    type: "text" | "link" | "image" | "file";
    envelope: {
        algorithm: "xchacha20poly1305";
        nonce: string;
        version: 1;
        dek: {
            ciphertext: string;
            nonce: string;
        };
        ciphertext?: string | undefined;
        blobRef?: string | undefined;
    };
    metadata: {
        size: number;
        filename?: string | undefined;
        mimeType?: string | undefined;
    };
    contentHash: string;
}>;
export type CreateClip = z.infer<typeof CreateClipSchema>;
/** Server -> client representation. */
export declare const ClipSchema: z.ZodObject<{
    id: z.ZodString;
    type: z.ZodEnum<["text", "link", "image", "file"]>;
    envelope: z.ZodObject<{
        version: z.ZodLiteral<1>;
        algorithm: z.ZodLiteral<"xchacha20poly1305">;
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
        nonce: z.ZodString;
        ciphertext: z.ZodOptional<z.ZodString>;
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
    metadata: z.ZodObject<{
        /** Plaintext byte size, for UI/quota only. */
        size: z.ZodNumber;
        /** Original filename for `file` clips (optional). */
        filename: z.ZodOptional<z.ZodString>;
        /** MIME type for image/file clips (optional). */
        mimeType: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        size: number;
        filename?: string | undefined;
        mimeType?: string | undefined;
    }, {
        size: number;
        filename?: string | undefined;
        mimeType?: string | undefined;
    }>;
    contentHash: z.ZodString;
    /** Device that originated the clip. */
    originDeviceId: z.ZodString;
    createdAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "text" | "link" | "image" | "file";
    id: string;
    createdAt: string;
    envelope: {
        algorithm: "xchacha20poly1305";
        nonce: string;
        version: 1;
        dek: {
            ciphertext: string;
            nonce: string;
        };
        ciphertext?: string | undefined;
        blobRef?: string | undefined;
    };
    metadata: {
        size: number;
        filename?: string | undefined;
        mimeType?: string | undefined;
    };
    contentHash: string;
    originDeviceId: string;
}, {
    type: "text" | "link" | "image" | "file";
    id: string;
    createdAt: string;
    envelope: {
        algorithm: "xchacha20poly1305";
        nonce: string;
        version: 1;
        dek: {
            ciphertext: string;
            nonce: string;
        };
        ciphertext?: string | undefined;
        blobRef?: string | undefined;
    };
    metadata: {
        size: number;
        filename?: string | undefined;
        mimeType?: string | undefined;
    };
    contentHash: string;
    originDeviceId: string;
}>;
export type Clip = z.infer<typeof ClipSchema>;
/** Cursor-based incremental pull. */
export declare const ListClipsQuerySchema: z.ZodObject<{
    /** Return clips created after this ISO timestamp. */
    since: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    limit: number;
    since?: string | undefined;
}, {
    since?: string | undefined;
    limit?: number | undefined;
}>;
export type ListClipsQuery = z.infer<typeof ListClipsQuerySchema>;
/** Pre-signed upload target for an encrypted blob (image/file). */
export declare const BlobUploadTicketSchema: z.ZodObject<{
    blobRef: z.ZodString;
    uploadUrl: z.ZodString;
    /** Headers the client must send with the PUT. */
    headers: z.ZodRecord<z.ZodString, z.ZodString>;
    expiresAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    blobRef: string;
    uploadUrl: string;
    headers: Record<string, string>;
    expiresAt: string;
}, {
    blobRef: string;
    uploadUrl: string;
    headers: Record<string, string>;
    expiresAt: string;
}>;
export type BlobUploadTicket = z.infer<typeof BlobUploadTicketSchema>;
//# sourceMappingURL=clip.d.ts.map