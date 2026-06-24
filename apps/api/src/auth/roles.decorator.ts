import { SetMetadata } from "@nestjs/common";

export type Role = "member" | "admin";
export const ROLES_KEY = "roles";

/** Restrict a route to the given role(s). Use with RolesGuard. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
