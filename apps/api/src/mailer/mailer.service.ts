import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";
import type { Env } from "../config/env";

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Email delivery via Resend. When RESEND_API_KEY is empty (local dev), emails
 * are logged to the console instead of sent — so the full auth flow is testable
 * without an external dependency.
 */
@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly resend: Resend | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService<Env, true>) {
    const apiKey = this.config.get("RESEND_API_KEY", { infer: true });
    this.from = this.config.get("EMAIL_FROM", { infer: true });
    this.resend = apiKey ? new Resend(apiKey) : null;
    if (!this.resend) {
      this.logger.warn(
        "RESEND_API_KEY not set — emails will be logged to the console.",
      );
    }
  }

  async send(input: SendMailInput): Promise<void> {
    if (!this.resend) {
      this.logger.log(
        `[DEV EMAIL] to=${input.to} subject="${input.subject}"\n${input.text}`,
      );
      return;
    }
    const { error } = await this.resend.emails.send({
      from: this.from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    if (error) {
      this.logger.error(`Failed to send email to ${input.to}: ${error.message}`);
      throw new Error(`Email delivery failed: ${error.message}`);
    }
  }
}
