import type { Express, Request } from "express";
import type { JwtAuth } from "@eristack/access/jwt-auth";
import type { Rbac } from "@eristack/access/rbac";
import { createOAuthConsumer, type OAuthConsumerDriver } from "@eristack/access/oauth";
import {
  createGoogleOAuthDriver,
  createMemoryOAuthIdpDriver,
} from "@eristack/access/oauth/client";
import { createPrismaOAuthPendingStore } from "@eristack/access/oauth/prisma";
import { createOAuthConsumerRouter } from "@eristack/access/oauth/express";
import { generateEntityId } from "@eristack/primitives/entity-id";

export type OAuthRuntime = {
  prisma: any;
  jwtAuth: JwtAuth;
  rbac: Rbac;
};

let cachedDrivers: Record<string, OAuthConsumerDriver> | undefined;

function oauthDrivers(): Record<string, OAuthConsumerDriver> {
  if (cachedDrivers) return cachedDrivers;
  const drivers: Record<string, OAuthConsumerDriver> = {};
  if (process.env.OAUTH_USE_MEMORY_IDP === "1") {
    drivers.memory = createMemoryOAuthIdpDriver("memory");
    cachedDrivers = drivers;
    return drivers;
  }
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error(
      "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required unless OAUTH_USE_MEMORY_IDP=1",
    );
  }
  drivers.google = createGoogleOAuthDriver({ clientId, clientSecret });
  cachedDrivers = drivers;
  return drivers;
}

export function registerOAuthRoutes(
  app: Express,
  resolve: (req: Request) => OAuthRuntime,
): void {
  app.use("/oauth", (req, res, next) => {
    const runtime = resolve(req);
    const port = process.env.PORT ?? "3001";
    const oauthRedirectUri =
      process.env.OAUTH_REDIRECT_URI?.trim() ||
      `http://127.0.0.1:${port}/oauth/memory/callback`;
    const oauth = createOAuthConsumer({
      drivers: oauthDrivers(),
      pendingStore: createPrismaOAuthPendingStore(runtime.prisma as never),
      allowedRedirectUris: [oauthRedirectUri],
    });
    return createOAuthConsumerRouter({
      consumer: oauth,
      async onCallback(result, _req, innerRes) {
        const existing = await runtime.prisma.oauthIdentity.findFirst({
          where: {
            provider: result.profile.provider,
            subject: result.profile.subject,
          },
        });
        let userId = existing?.userId as string | undefined;
        if (!userId) {
          userId = generateEntityId();
          await runtime.prisma.eristackAppUsers.create({
            data: {
              id: userId,
              displayName: result.profile.name ?? result.profile.email ?? "OAuth user",
              createdAt: new Date().toISOString(),
            },
          });
          await runtime.prisma.oauthIdentity.create({
            data: {
              id: generateEntityId(),
              provider: result.profile.provider,
              subject: result.profile.subject,
              userId,
            },
          });
          await runtime.rbac.assignRole({ subject: userId, role: "documents.clerk" });
        }
        const tokens = await runtime.jwtAuth.issueTokens({ subject: userId });
        innerRes.json(tokens);
      },
    })(req, res, next);
  });
}
