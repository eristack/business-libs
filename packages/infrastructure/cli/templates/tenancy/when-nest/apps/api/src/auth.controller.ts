import {
  Body,
  Controller,
  HttpCode,
  HttpException,
  Post,
  Req,
} from "@nestjs/common";
import { UsernameTakenError } from "@eristack/access/jwt-auth";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { createRateLimiter } from "@eristack/runtime/rate-limit";
import { appSchema, isUniqueViolation } from "@{{project.name}}/db";
import type { Request } from "express";
import { tenantOf } from "./tenant-context.js";
// @eristack:imports

const authLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });

@Controller("auth")
export class AuthRegisterController {
  @Post("register")
  @HttpCode(201)
  async register(
    @Req() req: Request,
    @Body() body: { username?: unknown; password?: unknown; displayName?: unknown; email?: unknown },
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
    const ctx = tenantOf(req);
    const userId = generateEntityId();
    try {
      await ctx.db.insert(appSchema.users).values({
        id: userId,
        displayName,
        createdAt: new Date().toISOString(),
      });
      await ctx.jwtAuth.registerCredentials({
        subject: userId,
        username,
        password,
      });
      await ctx.rbac.assignRole({ subject: userId, role: "documents.clerk" });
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
