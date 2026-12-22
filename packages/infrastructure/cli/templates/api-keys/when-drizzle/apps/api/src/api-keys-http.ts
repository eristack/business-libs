import type { Express, NextFunction, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { generateApiKey, hashApiKey, verifyApiKey } from "@eristack/access/api-key";
import type { AuthedRequest } from "@eristack/access/jwt-auth/express";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { createRateLimiter } from "@eristack/runtime/rate-limit";
import { apiKeys } from "@{{project.name}}/db";
import { sendError } from "./errors.js";

export type ApiKeyRuntime = {
  db: any;
  requireAuth: (req: Request, res: Response, next: NextFunction) => void;
};

export function registerApiKeyRoutes(
  app: Express,
  resolve: (req: Request) => ApiKeyRuntime,
): void {
  const partnerLimiter = createRateLimiter({ windowMs: 60_000, max: 60 });
  const apiKeyPepper = process.env.API_KEY_PEPPER?.trim() ?? "";

  async function requireApiKey(req: Request, res: Response, next: NextFunction) {
    const runtime = resolve(req);
    const limited = partnerLimiter.check(req.ip ?? "local");
    if (!limited.allowed) {
      sendError(res, 429, "RATE_LIMITED", "Too many partner requests");
      return;
    }
    const presented = req.header("x-api-key")?.trim() ?? "";
    const keyId = presented.length >= 16 ? presented.slice(4, 16) : "";
    const rows = keyId
      ? await runtime.db.select().from(apiKeys).where(eq(apiKeys.keyId, keyId)).limit(1)
      : [];
    const row = rows[0];
    if (!row || row.revokedAt || !verifyApiKey(presented, row.hash, apiKeyPepper)) {
      sendError(res, 401, "UNAUTHENTICATED", "Invalid API key");
      return;
    }
    await runtime.db
      .update(apiKeys)
      .set({ lastUsedAt: new Date().toISOString() })
      .where(eq(apiKeys.id, row.id));
    next();
  }

  app.post("/partner/keys", (req, res, next) => {
    resolve(req).requireAuth(req, res, next);
  }, async (req, res) => {
    const runtime = resolve(req);
    const generated = generateApiKey("esk");
    const partnerId =
      typeof req.body?.partnerId === "string" && req.body.partnerId.trim()
        ? req.body.partnerId.trim()
        : (req as AuthedRequest).auth!.subject;
    await runtime.db.insert(apiKeys).values({
      id: generateEntityId(),
      keyId: generated.keyId,
      hash: hashApiKey(generated.key, apiKeyPepper),
      partnerId,
      label: typeof req.body?.label === "string" ? req.body.label : "partner",
      createdAt: new Date().toISOString(),
      lastUsedAt: null,
      revokedAt: null,
    });
    res.status(201).json({ key: generated.key, keyId: generated.keyId });
  });

  app.get("/partner/ping", requireApiKey, (_req, res) => {
    res.json({ ok: true });
  });
}
