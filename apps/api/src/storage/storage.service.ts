import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { Env } from "../config/env";

const SIGNED_URL_TTL = 60 * 10; // 10 minutes

/**
 * Issues short-lived signed URLs for encrypted blobs in Supabase Storage.
 * The server only ever handles ciphertext: clients encrypt before upload and
 * decrypt after download, so Storage holds opaque blobs.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: SupabaseClient | null;
  private readonly bucket: string;

  constructor(private readonly config: ConfigService<Env, true>) {
    const url = this.config.get("SUPABASE_URL", { infer: true });
    const key = this.config.get("SUPABASE_SERVICE_ROLE_KEY", { infer: true });
    this.bucket = this.config.get("SUPABASE_BLOB_BUCKET", { infer: true });
    this.client = url && key ? createClient(url, key) : null;
    if (!this.client) {
      this.logger.warn(
        "Supabase Storage not configured — blob (image/file) clips are disabled.",
      );
    }
  }

  get enabled(): boolean {
    return this.client !== null;
  }

  private require(): SupabaseClient {
    if (!this.client) {
      throw new ServiceUnavailableException("Object storage is not configured");
    }
    return this.client;
  }

  /** Create a signed upload target for a new encrypted blob owned by `userId`. */
  async createUpload(userId: string): Promise<{
    blobRef: string;
    uploadUrl: string;
    headers: Record<string, string>;
    expiresAt: string;
  }> {
    const blobRef = `${userId}/${randomUUID()}`;
    const { data, error } = await this.require()
      .storage.from(this.bucket)
      .createSignedUploadUrl(blobRef);
    if (error || !data) {
      throw new ServiceUnavailableException(
        `Failed to create upload URL: ${error?.message}`,
      );
    }
    return {
      blobRef,
      uploadUrl: data.signedUrl,
      headers: { "x-upsert": "false" },
      expiresAt: new Date(Date.now() + SIGNED_URL_TTL * 1000).toISOString(),
    };
  }

  /** Signed download URL for an existing blob (ownership checked by caller). */
  async createDownloadUrl(blobRef: string): Promise<string> {
    const { data, error } = await this.require()
      .storage.from(this.bucket)
      .createSignedUrl(blobRef, SIGNED_URL_TTL);
    if (error || !data) {
      throw new ServiceUnavailableException(
        `Failed to create download URL: ${error?.message}`,
      );
    }
    return data.signedUrl;
  }

  async remove(blobRefs: string[]): Promise<void> {
    if (!this.client || blobRefs.length === 0) return;
    await this.client.storage.from(this.bucket).remove(blobRefs);
  }
}
