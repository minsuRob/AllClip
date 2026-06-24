import type {
  AuthTokens,
  BlobUploadTicket,
  Clip,
  CompletePasswordReset,
  CreateClip,
  Device,
  ListClipsQuery,
  LoginRequest,
  SignupRequest,
} from "@allclip/core";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface MeResponse {
  id: string;
  email: string;
  displayName: string | null;
  emailVerifiedAt: string | null;
  keyEnvelope: unknown;
  createdAt: string;
}

/**
 * Typed REST client for the AllClip API. Shared by mobile and desktop.
 * Holds the current access/refresh tokens and transparently retries once
 * after refreshing on a 401.
 */
export class AllClipClient {
  private accessToken?: string;
  private refreshToken?: string;

  constructor(private readonly baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  get tokens(): AuthTokens | undefined {
    if (!this.accessToken || !this.refreshToken) return undefined;
    return {
      accessToken: this.accessToken,
      refreshToken: this.refreshToken,
      accessTokenExpiresIn: 0,
    };
  }

  setTokens(tokens: AuthTokens): void {
    this.accessToken = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;
  }

  clearTokens(): void {
    this.accessToken = undefined;
    this.refreshToken = undefined;
  }

  // ── Auth ──────────────────────────────────────────────────────────────────
  signup(body: SignupRequest): Promise<{ userId: string }> {
    return this.request("POST", "/auth/signup", { body, auth: false });
  }

  verifyEmail(token: string): Promise<void> {
    return this.request("POST", "/auth/verify-email", {
      body: { token },
      auth: false,
    });
  }

  async login(body: LoginRequest): Promise<AuthTokens> {
    const tokens = await this.request<AuthTokens>("POST", "/auth/login", {
      body,
      auth: false,
    });
    this.setTokens(tokens);
    return tokens;
  }

  async refresh(): Promise<AuthTokens> {
    if (!this.refreshToken) throw new ApiError(401, "No refresh token");
    const tokens = await this.request<AuthTokens>("POST", "/auth/refresh", {
      body: { refreshToken: this.refreshToken },
      auth: false,
    });
    this.setTokens(tokens);
    return tokens;
  }

  async logout(): Promise<void> {
    if (this.refreshToken) {
      await this.request("POST", "/auth/logout", {
        body: { refreshToken: this.refreshToken },
        auth: false,
      }).catch(() => undefined);
    }
    this.clearTokens();
  }

  requestPasswordReset(email: string): Promise<void> {
    return this.request("POST", "/auth/password-reset/request", {
      body: { email },
      auth: false,
    });
  }

  completePasswordReset(body: CompletePasswordReset): Promise<void> {
    return this.request("POST", "/auth/password-reset/complete", {
      body,
      auth: false,
    });
  }

  me(): Promise<MeResponse> {
    return this.request("GET", "/me");
  }

  // ── Clips ─────────────────────────────────────────────────────────────────
  createClip(body: CreateClip): Promise<Clip> {
    return this.request("POST", "/clips", { body });
  }

  listClips(query: Partial<ListClipsQuery> = {}): Promise<Clip[]> {
    const qs = new URLSearchParams();
    if (query.since) qs.set("since", query.since);
    if (query.limit) qs.set("limit", String(query.limit));
    const suffix = qs.toString() ? `?${qs}` : "";
    return this.request("GET", `/clips${suffix}`);
  }

  deleteClip(id: string): Promise<void> {
    return this.request("DELETE", `/clips/${id}`);
  }

  requestBlobUpload(): Promise<BlobUploadTicket> {
    return this.request("POST", "/clips/blobs/upload", {});
  }

  async getBlobDownloadUrl(clipId: string): Promise<string> {
    const res = await this.request<{ downloadUrl: string }>(
      "GET",
      `/clips/${clipId}/blob`,
    );
    return res.downloadUrl;
  }

  // ── Devices ───────────────────────────────────────────────────────────────
  listDevices(): Promise<Device[]> {
    return this.request("GET", "/devices");
  }

  revokeDevice(id: string): Promise<void> {
    return this.request("DELETE", `/devices/${id}`);
  }

  // ── Internals ─────────────────────────────────────────────────────────────
  private async request<T>(
    method: string,
    path: string,
    opts: { body?: unknown; auth?: boolean; retry?: boolean } = {},
  ): Promise<T> {
    const auth = opts.auth !== false;
    const headers: Record<string, string> = {};
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    const res = await fetch(`${this.baseUrl}/api${path}`, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });

    // Transparently refresh once on expiry.
    if (res.status === 401 && auth && this.refreshToken && !opts.retry) {
      await this.refresh();
      return this.request(method, path, { ...opts, retry: true });
    }

    if (res.status === 204) return undefined as T;
    const text = await res.text();
    const data = text ? JSON.parse(text) : undefined;
    if (!res.ok) {
      throw new ApiError(res.status, `${method} ${path} → ${res.status}`, data);
    }
    return data as T;
  }
}
