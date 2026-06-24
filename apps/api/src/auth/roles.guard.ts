import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "./jwt-access.strategy";
import { ROLES_KEY, type Role } from "./roles.decorator";

/** Authorizes routes annotated with @Roles(). Runs after JwtAuthGuard. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const user = context.switchToHttp().getRequest()
      .user as AuthenticatedUser;
    const record = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: { role: true },
    });
    if (!record || !required.includes(record.role)) {
      throw new ForbiddenException("Insufficient role");
    }
    return true;
  }
}
