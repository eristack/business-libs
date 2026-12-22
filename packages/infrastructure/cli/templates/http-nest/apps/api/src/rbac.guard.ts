import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { PermissionName, Rbac } from "@eristack/access/rbac";
import { PERMISSION_KEY, RBAC } from "@eristack/access/rbac/nest";

@Injectable()
export class AppRbacGuard implements CanActivate {
  private readonly reflector = new Reflector();

  constructor(@Inject(RBAC) private readonly rbac: Rbac) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<
      PermissionName | undefined
    >(PERMISSION_KEY, [context.getHandler(), context.getClass()]);
    if (!permission) return true;

    const req = context.switchToHttp().getRequest<{
      subject?: string;
      auth?: { subject?: string };
      user?: { id?: string; sub?: string };
    }>();
    const subject =
      req.subject ?? req.auth?.subject ?? req.user?.id ?? req.user?.sub;
    if (!subject) throw new UnauthorizedException("Missing subject");

    const ok = await this.rbac.can(subject, permission);
    if (!ok) {
      throw new ForbiddenException(`Not allowed to "${permission}"`);
    }
    return true;
  }
}
