import {
  Body,
  Controller,
  HttpCode,
  HttpException,
  Inject,
  Post,
  Req,
} from "@nestjs/common";
import { UsernameTakenError, type JwtAuth } from "@eristack/access/jwt-auth";
import { JWT_AUTH } from "@eristack/access/jwt-auth/nest";
import type { Rbac } from "@eristack/access/rbac";
import { RBAC } from "@eristack/access/rbac/nest";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { createRateLimiter } from "@eristack/runtime/rate-limit";
import {
  isUniqueViolation,
  type AppDatabaseBoot,
} from "@{{project.name}}/db";
import type { Request } from "express";
import { APP_DATABASE } from "./tokens.js";
// @eristack:imports

const authLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });

@Controller("auth")
export class AuthRegisterController {
  constructor(
    @Inject(APP_DATABASE) private readonly boot: AppDatabaseBoot,
    @Inject(JWT_AUTH) private readonly jwtAuth: JwtAuth,
    @Inject(RBAC) private readonly rbac: Rbac,
  ) {}

  @Post("register")
  @HttpCode(201)
  async register(
    @Req() req: Request,
    @Body() body: { username?: unknown; password?: unknown; displayName?: unknown },
  ) {
    const limited = authLimiter.check(req.ip ?? "local");
    if (!limited.allowed) {
      throw new HttpException(
        { error: { code: "RATE_LIMITED", message: "Too many auth attempts" } },
        429,
      );
    }
    const username = typeof body?.username === "string" ? body.username : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const displayName =
      typeof body?.displayName === "string" ? body.displayName : username;
    if (!username || !password) {
      throw new HttpException(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "username and password are required",
          },
        },
        400,
      );
    }
    const userId = generateEntityId();
    try {
      await this.boot.prisma.eristackAppUsers.create({
        data: {
          id: userId,
          displayName,
          createdAt: new Date().toISOString(),
        },
      });
      await this.jwtAuth.registerCredentials({
        subject: userId,
        username,
        password,
      });
      await this.rbac.assignRole({ subject: userId, role: "documents.clerk" });
      // @eristack:auth-registered
      return { id: userId, username };
    } catch (error) {
      if (error instanceof UsernameTakenError || isUniqueViolation(error)) {
        throw new HttpException(
          {
            error: {
              code: "CONFLICT_UNIQUE",
              message: "Username is already registered",
            },
          },
          409,
        );
      }
      throw error;
    }
  }
}
