import { Body, Controller, HttpCode, Post } from "@nestjs/common";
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

  @Post("signup")
  signup(
    @Body(new ZodValidationPipe(SignupRequestSchema)) dto: SignupRequest,
  ) {
    return this.auth.signup(dto);
  }

  @Post("verify-email")
  @HttpCode(204)
  async verifyEmail(
    @Body(new ZodValidationPipe(VerifyEmailRequestSchema))
    dto: VerifyEmailRequest,
  ) {
    await this.auth.verifyEmail(dto.token);
  }

  @Post("login")
  @HttpCode(200)
  login(@Body(new ZodValidationPipe(LoginRequestSchema)) dto: LoginRequest) {
    return this.auth.login(dto);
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
