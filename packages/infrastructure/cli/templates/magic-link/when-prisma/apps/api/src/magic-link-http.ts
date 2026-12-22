import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Express, Request } from "express";
import type { JwtAuth } from "@eristack/access/jwt-auth";
import { createCommsHub } from "@eristack/messaging/comms";
import { createPrismaCommsStore } from "@eristack/messaging/comms/prisma";
import { createMemoryCommsDriver } from "@eristack/messaging/comms/testing";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { sendError } from "./errors.js";

export type MagicRuntime = {
  prisma: any;
  jwtAuth: JwtAuth;
};

const capturedMagicLinks: string[] = [];

function hashMagicToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function magicTokenEquals(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function rememberMagicEmail(
  prisma: any,
  body: { email?: unknown; username?: unknown },
  userId: string,
): Promise<void> {
  const username = typeof body?.username === "string" ? body.username : "";
  const email =
    typeof body?.email === "string" && body.email.trim()
      ? body.email.trim().toLowerCase()
      : `${username}@example.test`;
  await prisma.magicLinkEmail.create({ data: { email, userId } });
}

export function registerMagicLinkRoutes(
  app: Express,
  resolve: (req: Request) => MagicRuntime,
): void {
  app.post("/auth/magic-link", async (req, res) => {
    const runtime = resolve(req);
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!email) {
      sendError(res, 400, "VALIDATION_ERROR", "email is required");
      return;
    }
    const identity = await runtime.prisma.magicLinkEmail.findUnique({ where: { email } });
    if (identity) {
      const token = randomBytes(24).toString("base64url");
      await runtime.prisma.magicLinkToken.create({
        data: {
          id: generateEntityId(),
          userId: identity.userId,
          tokenHash: hashMagicToken(token),
          expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
          consumedAt: null,
        },
      });
      const memoryDriver = createMemoryCommsDriver("memory");
      const commsHub = createCommsHub({
        store: createPrismaCommsStore(runtime.prisma as never),
        drivers: {
          memory: {
            ...memoryDriver,
            async send(input) {
              capturedMagicLinks.push(input.text ?? input.html ?? "");
              return memoryDriver.send(input);
            },
          },
        },
      });
      const publicUrl = process.env.APP_PUBLIC_URL?.trim() || "http://127.0.0.1";
      await commsHub.send({
        channel: "email",
        vendor: "memory",
        idempotencyKey: `magic-${identity.userId}-${token.slice(0, 8)}`,
        to: email,
        subject: "Sign in",
        text: `Open ${publicUrl}/accept-magic?token=${token}`,
      });
    }
    res.status(202).json({ ok: true });
  });

  app.post("/auth/magic-link/redeem", async (req, res) => {
    const runtime = resolve(req);
    const token = typeof req.body?.token === "string" ? req.body.token : "";
    if (!token) {
      sendError(res, 400, "VALIDATION_ERROR", "token is required");
      return;
    }
    const tokenHash = hashMagicToken(token);
    const rows = await runtime.prisma.magicLinkToken.findMany();
    const match = rows.find(
      (row: { consumedAt: string | null; tokenHash: string; expiresAt: string }) =>
        !row.consumedAt &&
        magicTokenEquals(row.tokenHash, tokenHash) &&
        new Date(row.expiresAt).getTime() > Date.now(),
    );
    if (!match) {
      sendError(res, 401, "UNAUTHENTICATED", "Invalid or expired magic link");
      return;
    }
    await runtime.prisma.magicLinkToken.update({
      where: { id: match.id },
      data: { consumedAt: new Date().toISOString() },
    });
    const tokens = await runtime.jwtAuth.issueTokens({ subject: match.userId });
    res.json(tokens);
  });

  app.get("/auth/magic-link/capture", (_req, res) => {
    if (process.env.MAGIC_LINK_CAPTURE !== "1") {
      sendError(res, 404, "NOT_FOUND", "Not found");
      return;
    }
    res.json({ messages: capturedMagicLinks });
  });
}
