import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type {
  AuthTokens,
  CompletePasswordReset,
  JwtAccessPayload,
  LoginRequest,
  SignupRequest,
} from "@allclip/core";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import { MailerService } from "../mailer/mailer.service";
import { AuditService } from "../audit/audit.service";
import type { Env } from "../config/env";
import { generateOpaqueToken, hashToken } from "../common/tokens";

const EMAIL_TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24h

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService<Env, true>,
    private readonly audit: AuditService,
  ) {}

  // ── Signup ────────────────────────────────────────────────────────────────
  async signup(dto: SignupRequest, ip?: string): Promise<{ userId: string }> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException("이미 등록된 이메일입니다");
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        displayName: dto.displayName,
        keyEnvelope: dto.keyEnvelope as object,
        devices: {
          create: { name: dto.device.name, platform: dto.device.platform },
        },
      },
    });

    await this.sendVerificationEmail(user.id, dto.email);
    await this.audit.record("auth.signup", { userId: user.id, ip });
    return { userId: user.id };
  }

  // ── Email verification ──────────────────────────────────────────────────────
  async sendVerificationEmail(userId: string, email: string): Promise<void> {
    const token = generateOpaqueToken();
    await this.prisma.emailToken.create({
      data: {
        userId,
        type: "verify_email",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + EMAIL_TOKEN_TTL_MS),
      },
    });
    const url = `${this.config.get("APP_PUBLIC_URL", { infer: true })}/verify-email?token=${token}`;
    await this.mailer.send({
      to: email,
      subject: "AllClip 이메일 인증",
      text: `아래 링크로 이메일을 인증하세요:\n${url}\n\n24시간 내에 인증해주세요.`,
      html: `<p>AllClip 이메일 인증을 완료하세요.</p><p><a href="${url}">이메일 인증하기</a></p><p>24시간 내에 인증해주세요.</p>`,
    });
  }

  async verifyEmail(token: string): Promise<void> {
    const record = await this.consumeEmailToken(token, "verify_email");
    await this.prisma.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: new Date() },
    });
    await this.audit.record("auth.email.verified", { userId: record.userId });
  }

  // ── Login ───────────────────────────────────────────────────────────────────
  async login(dto: LoginRequest, ip?: string): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    // Constant-ish work even when the user is missing, to blunt enumeration.
    const ok = user
      ? await argon2.verify(user.passwordHash, dto.password).catch(() => false)
      : await argon2
          .hash(dto.password, { type: argon2.argon2id })
          .then(() => false);
    if (!user || !ok) {
      await this.audit.record("auth.login.failed", {
        ip,
        metadata: { email: dto.email },
      });
      throw new UnauthorizedException("이메일 또는 비밀번호가 올바르지 않습니다");
    }
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException("EMAIL_NOT_VERIFIED");
    }

    const device = await this.resolveDevice(
      user.id,
      dto.device.name,
      dto.device.platform,
    );
    const tokens = await this.issueTokens(user.id, user.email, device.id);
    await this.audit.record("auth.login.success", {
      userId: user.id,
      deviceId: device.id,
      ip,
    });
    return tokens;
  }

  // ── Refresh (rotation + reuse detection) ────────────────────────────────────
  async refresh(refreshToken: string): Promise<AuthTokens> {
    const tokenHash = hashToken(refreshToken);
    const session = await this.prisma.session.findUnique({
      where: { refreshTokenHash: tokenHash },
    });
    if (!session) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    // Reuse of an already-rotated/revoked token → compromise. Nuke the device's sessions.
    if (session.revokedAt || session.replacedById) {
      this.logger.warn(
        `Refresh token reuse detected for device ${session.deviceId}; revoking sessions`,
      );
      await this.prisma.session.updateMany({
        where: { deviceId: session.deviceId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.audit.record("auth.refresh.reuse", {
        userId: session.userId,
        deviceId: session.deviceId,
      });
      throw new UnauthorizedException("Refresh token reuse detected");
    }
    if (session.expiresAt < new Date()) {
      throw new UnauthorizedException("Refresh token expired");
    }

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: session.userId },
    });
    const tokens = await this.issueTokens(
      user.id,
      user.email,
      session.deviceId,
    );
    // Mark the old session rotated.
    await this.prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return tokens;
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken);
    await this.prisma.session.updateMany({
      where: { refreshTokenHash: tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  // ── Password reset ────────────────────────────────────────────────────────
  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Always succeed silently to avoid leaking which emails exist.
    if (!user) return;

    const token = generateOpaqueToken();
    await this.prisma.emailToken.create({
      data: {
        userId: user.id,
        type: "password_reset",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + EMAIL_TOKEN_TTL_MS),
      },
    });
    const url = `${this.config.get("APP_PUBLIC_URL", { infer: true })}/reset-password?token=${token}`;
    await this.mailer.send({
      to: email,
      subject: "AllClip 비밀번호 재설정",
      text: `비밀번호를 재설정하려면 아래 링크를 여세요:\n${url}\n\n요청하지 않았다면 무시하세요.`,
      html: `<p>비밀번호 재설정 요청.</p><p><a href="${url}">비밀번호 재설정</a></p><p>요청하지 않았다면 무시하세요.</p>`,
    });
  }

  async completePasswordReset(dto: CompletePasswordReset): Promise<void> {
    const record = await this.consumeEmailToken(dto.token, "password_reset");
    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });
    await this.prisma.$transaction([
      // New password + re-wrapped key envelope (MK is unchanged → no clip re-encryption).
      this.prisma.user.update({
        where: { id: record.userId },
        data: {
          passwordHash,
          keyEnvelope: dto.keyEnvelope as object,
        },
      }),
      // Force re-auth on all devices after a password reset.
      this.prisma.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    await this.audit.record("auth.password.reset", { userId: record.userId });
  }

  // ── Helpers ──────────────────────────────────────────────────────────────
  private async issueTokens(
    userId: string,
    email: string,
    deviceId: string,
  ): Promise<AuthTokens> {
    const accessTtl = this.config.get("JWT_ACCESS_TTL", { infer: true });
    const refreshTtl = this.config.get("JWT_REFRESH_TTL", { infer: true });

    const payload: JwtAccessPayload = {
      sub: userId,
      did: deviceId,
      email,
      type: "access",
    };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get("JWT_ACCESS_SECRET", { infer: true }),
      expiresIn: accessTtl,
    });

    const refreshToken = generateOpaqueToken(48);
    await this.prisma.session.create({
      data: {
        userId,
        deviceId,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
      },
    });
    await this.prisma.device.update({
      where: { id: deviceId },
      data: { lastSeenAt: new Date() },
    });

    return { accessToken, refreshToken, accessTokenExpiresIn: accessTtl };
  }

  private async resolveDevice(
    userId: string,
    name: string,
    platform: SignupRequest["device"]["platform"],
  ) {
    const existing = await this.prisma.device.findFirst({
      where: { userId, name, platform, revokedAt: null },
    });
    if (existing) return existing;
    return this.prisma.device.create({
      data: { userId, name, platform },
    });
  }

  private async consumeEmailToken(
    token: string,
    type: "verify_email" | "password_reset",
  ) {
    const tokenHash = hashToken(token);
    const record = await this.prisma.emailToken.findUnique({
      where: { tokenHash },
    });
    if (!record || record.type !== type) {
      throw new UnauthorizedException("유효하지 않은 토큰입니다");
    }
    if (record.consumedAt) {
      throw new UnauthorizedException("이미 사용된 토큰입니다");
    }
    if (record.expiresAt < new Date()) {
      throw new UnauthorizedException("만료된 토큰입니다");
    }
    await this.prisma.emailToken.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    return record;
  }
}
