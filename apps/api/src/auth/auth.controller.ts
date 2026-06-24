import { Body, Controller, HttpCode, Ip, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import {
  CompletePasswordResetSchema,
  LoginRequestSchema,
  RefreshRequestSchema,
  RequestPasswordResetSchema,
  SignupRequestSchema,
  VerifyEmailRequestSchema,
  type CompletePasswordReset,
  type LoginRequest,
  type RefreshRequest,
  type RequestPasswordReset,
  type SignupRequest,
  type VerifyEmailRequest,
} from "@allclip/core";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Tighter limits on account-creation + credential endpoints.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("signup")
  signup(
    @Body(new ZodValidationPipe(SignupRequestSchema)) dto: SignupRequest,
    @Ip() ip: string,
  ) {
    return this.auth.signup(dto, ip);
  }

  @Post("verify-email")
  @HttpCode(204)
  async verifyEmail(
    @Body(new ZodValidationPipe(VerifyEmailRequestSchema))
    dto: VerifyEmailRequest,
  ) {
    await this.auth.verifyEmail(dto.token);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("login")
  @HttpCode(200)
  login(
    @Body(new ZodValidationPipe(LoginRequestSchema)) dto: LoginRequest,
    @Ip() ip: string,
  ) {
    return this.auth.login(dto, ip);
  }

  @Post("refresh")
  @HttpCode(200)
  refresh(
    @Body(new ZodValidationPipe(RefreshRequestSchema)) dto: RefreshRequest,
  ) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post("logout")
  @HttpCode(204)
  async logout(
    @Body(new ZodValidationPipe(RefreshRequestSchema)) dto: RefreshRequest,
  ) {
    await this.auth.logout(dto.refreshToken);
  }

  @Post("password-reset/request")
  @HttpCode(202)
  async requestPasswordReset(
    @Body(new ZodValidationPipe(RequestPasswordResetSchema))
    dto: RequestPasswordReset,
  ) {
    await this.auth.requestPasswordReset(dto.email);
  }

  @Post("password-reset/complete")
  @HttpCode(204)
  async completePasswordReset(
    @Body(new ZodValidationPipe(CompletePasswordResetSchema))
    dto: CompletePasswordReset,
  ) {
    await this.auth.completePasswordReset(dto);
  }
}
