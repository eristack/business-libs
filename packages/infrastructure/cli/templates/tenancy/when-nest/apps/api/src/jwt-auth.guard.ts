import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { createRequireAuth } from "@eristack/access/jwt-auth/rest";
import type { Request } from "express";
import { tenantOf } from "./tenant-context.js";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<
      Request & { auth?: unknown }
    >();
    const requireAuth = createRequireAuth({ jwtAuth: tenantOf(req).jwtAuth });
    const result = await requireAuth({
      headers: {
        get: (name) => {
          const value = req.headers[name.toLowerCase()] ?? req.headers[name];
          if (Array.isArray(value)) return value[0] ?? null;
          return value ?? null;
        },
      },
    });
    if (!result.ok) {
      throw new UnauthorizedException(result.error);
    }
    req.auth = result.auth;
    return true;
  }
}
