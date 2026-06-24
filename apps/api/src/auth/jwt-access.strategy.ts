import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import type { JwtAccessPayload } from "@allclip/core";
import { ExtractJwt, Strategy } from "passport-jwt";
import type { Env } from "../config/env";

export interface AuthenticatedUser {
  userId: string;
  deviceId: string;
  email: string;
}

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(Strategy, "jwt-access") {
  constructor(config: ConfigService<Env, true>) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get("JWT_ACCESS_SECRET", { infer: true }),
    });
  }

  validate(payload: JwtAccessPayload): AuthenticatedUser {
    if (payload.type !== "access" || !payload.sub || !payload.did) {
      throw new UnauthorizedException("Invalid access token");
    }
    return { userId: payload.sub, deviceId: payload.did, email: payload.email };
  }
}
