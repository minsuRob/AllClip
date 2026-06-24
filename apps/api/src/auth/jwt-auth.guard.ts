import { Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

/** Protects routes with a valid access JWT. */
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt-access") {}
