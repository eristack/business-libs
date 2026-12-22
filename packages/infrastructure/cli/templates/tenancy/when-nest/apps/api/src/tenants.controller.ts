import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Inject,
  Post,
  Res,
} from "@nestjs/common";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Response } from "express";
import type { TenancyBoot } from "@{{project.name}}/db";
import { buildTenantContext } from "./tenant-context.js";
import { APP_DATABASE } from "./tokens.js";
import { requireEnv } from "./env.js";

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

@Controller("admin/tenants")
export class TenantsController {
  constructor(@Inject(APP_DATABASE) private readonly tenancy: TenancyBoot) {}

  @Post()
  @HttpCode(201)
  async provision(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: { key?: unknown; name?: unknown },
    @Res() res: Response,
  ) {
    const expected = requireEnv("OPERATOR_TOKEN");
    const header = authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
    if (!token || !timingSafeEqual(digest(token), digest(expected))) {
      res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Operator authentication required" },
      });
      return;
    }
    const key = typeof body?.key === "string" ? body.key : "";
    const name = typeof body?.name === "string" ? body.name : key;
    if (!key) {
      res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "key is required" },
      });
      return;
    }
    const record = await this.tenancy.runtime.provision({ key, name }, async (handle) => {
      await buildTenantContext(handle.db, this.tenancy.dialect, key);
    });
    res.status(201).json(record);
  }
}
