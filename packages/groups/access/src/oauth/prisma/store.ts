import type { AppDbDialect } from "@eristack/prisma";
import {
  fromPrismaTimestamp,
  isRecordNotFound,
  resolvePrismaProvider,
  runInTransaction,
  toPrismaIsoTimestamp,
  type PrismaClientLike,
  type PrismaTransactionClient,
} from "@eristack/prisma";
import type { OAuthPendingLogin, OAuthPendingLoginStore } from "../core/types.js";
import type {
  AuthorizationCodeRecord,
  IssuedAccessToken,
  OAuthProviderStore,
  RegisteredOAuthClient,
} from "../provider/types.js";

export type EristackOAuthPendingLoginRow = {
  state: string;
  provider: string;
  codeVerifier: string;
  redirectUri: string;
  scopes: string | null;
  metadataJson: string | null;
  createdAt: string;
  expiresAt: string;
};

export type EristackOAuthPendingLoginDelegate = {
  create(args: {
    data: {
      state: string;
      provider: string;
      codeVerifier: string;
      redirectUri: string;
      scopes?: string | null;
      metadataJson?: string | null;
      createdAt: Date | string;
      expiresAt: Date | string;
    };
  }): Promise<unknown>;
  findUnique(args: { where: { state: string } }): Promise<{
    state: string;
    provider: string;
    codeVerifier: string;
    redirectUri: string;
    scopes: string | null;
    metadataJson: string | null;
    createdAt: Date | string;
    expiresAt: Date | string;
  } | null>;
  delete(args: { where: { state: string } }): Promise<unknown>;
};

export type EristackOAuthProviderClientRow = {
  clientId: string;
  clientSecretHash: string | null;
  redirectUrisJson: string;
  allowedScopesJson: string;
  createdAt: string;
};

export type EristackOAuthProviderClientDelegate = {
  create(args: {
    data: {
      clientId: string;
      clientSecretHash?: string | null;
      redirectUrisJson: string;
      allowedScopesJson: string;
      createdAt: Date | string;
    };
  }): Promise<unknown>;
  findUnique(args: {
    where: { clientId: string };
  }): Promise<{
    clientId: string;
    clientSecretHash: string | null;
    redirectUrisJson: string;
    allowedScopesJson: string;
    createdAt: Date | string;
  } | null>;
};

export type EristackOAuthProviderAuthorizationCodeRow = {
  code: string;
  clientId: string;
  redirectUri: string;
  subject: string;
  scopesJson: string;
  codeChallenge: string;
  createdAt: string;
  expiresAt: string;
};

export type EristackOAuthProviderAuthorizationCodeDelegate = {
  create(args: {
    data: {
      code: string;
      clientId: string;
      redirectUri: string;
      subject: string;
      scopesJson: string;
      codeChallenge: string;
      createdAt: Date | string;
      expiresAt: Date | string;
    };
  }): Promise<unknown>;
  findUnique(args: { where: { code: string } }): Promise<{
    code: string;
    clientId: string;
    redirectUri: string;
    subject: string;
    scopesJson: string;
    codeChallenge: string;
    createdAt: Date | string;
    expiresAt: Date | string;
  } | null>;
  delete(args: { where: { code: string } }): Promise<unknown>;
};

export type EristackOAuthProviderAccessTokenRow = {
  token: string;
  clientId: string;
  subject: string;
  scopesJson: string;
  createdAt: string;
  expiresAt: string;
};

export type EristackOAuthProviderAccessTokenDelegate = {
  create(args: {
    data: {
      token: string;
      clientId: string;
      subject: string;
      scopesJson: string;
      createdAt: Date | string;
      expiresAt: Date | string;
    };
  }): Promise<unknown>;
  findUnique(args: { where: { token: string } }): Promise<{
    token: string;
    clientId: string;
    subject: string;
    scopesJson: string;
    createdAt: Date | string;
    expiresAt: Date | string;
  } | null>;
};

export type OAuthPrismaClient = PrismaClientLike & {
  eristackOAuthPendingLogin: EristackOAuthPendingLoginDelegate;
  eristackOAuthProviderClient: EristackOAuthProviderClientDelegate;
  eristackOAuthProviderAuthorizationCode: EristackOAuthProviderAuthorizationCodeDelegate;
  eristackOAuthProviderAccessToken: EristackOAuthProviderAccessTokenDelegate;
};

export type CreatePrismaOAuthStoreOptions = {
  prisma: OAuthPrismaClient;
  /** When omitted, inferred from `prisma._activeProvider` (from `openPrisma` or test client). */
  provider?: AppDbDialect;
};

function resolveOAuthBinding(
  prismaOrOptions: OAuthPrismaClient | CreatePrismaOAuthStoreOptions,
): { prisma: OAuthPrismaClient; provider: AppDbDialect } {
  if ("prisma" in prismaOrOptions) {
    return {
      prisma: prismaOrOptions.prisma,
      provider: resolvePrismaProvider(prismaOrOptions.prisma, prismaOrOptions.provider),
    };
  }
  return {
    prisma: prismaOrOptions,
    provider: resolvePrismaProvider(prismaOrOptions),
  };
}

function mapPendingRow(row: {
  state: string;
  provider: string;
  codeVerifier: string;
  redirectUri: string;
  scopes: string | null;
  metadataJson: string | null;
  createdAt: Date | string;
  expiresAt: Date | string;
}): OAuthPendingLogin {
  return {
    state: row.state,
    provider: row.provider,
    codeVerifier: row.codeVerifier,
    redirectUri: row.redirectUri,
    scopes: row.scopes ?? undefined,
    metadata: row.metadataJson
      ? (JSON.parse(row.metadataJson) as Record<string, string>)
      : undefined,
    createdAt: fromPrismaTimestamp(row.createdAt) ?? "",
    expiresAt: fromPrismaTimestamp(row.expiresAt) ?? "",
  };
}

function isoExpired(iso: string | null): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() < Date.now();
}

export function createPrismaOAuthPendingStore(
  prismaOrOptions: OAuthPrismaClient | CreatePrismaOAuthStoreOptions,
): OAuthPendingLoginStore {
  const { prisma, provider } = resolveOAuthBinding(prismaOrOptions);
  const writeIso = (iso: string) => toPrismaIsoTimestamp(iso, provider);

  return {
    async save(pending) {
      await prisma.eristackOAuthPendingLogin.create({
        data: {
          state: pending.state,
          provider: pending.provider,
          codeVerifier: pending.codeVerifier,
          redirectUri: pending.redirectUri,
          scopes: pending.scopes ?? null,
          metadataJson: pending.metadata ? JSON.stringify(pending.metadata) : null,
          createdAt: writeIso(pending.createdAt),
          expiresAt: writeIso(pending.expiresAt),
        },
      });
    },

    async consume(state) {
      return runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as OAuthPrismaClient;
        const row = await client.eristackOAuthPendingLogin.findUnique({ where: { state } });
        if (!row) return null;
        try {
          await client.eristackOAuthPendingLogin.delete({ where: { state } });
        } catch (err) {
          if (isRecordNotFound(err)) return null;
          throw err;
        }
        const expiresAt = fromPrismaTimestamp(row.expiresAt);
        if (isoExpired(expiresAt)) return null;
        return mapPendingRow(row);
      });
    },
  };
}

export function createPrismaOAuthProviderStore(
  prismaOrOptions: OAuthPrismaClient | CreatePrismaOAuthStoreOptions,
): OAuthProviderStore {
  const { prisma, provider } = resolveOAuthBinding(prismaOrOptions);
  const writeIso = (iso: string) => toPrismaIsoTimestamp(iso, provider);

  return {
    async saveClient(client) {
      await prisma.eristackOAuthProviderClient.create({
        data: {
          clientId: client.clientId,
          clientSecretHash: client.clientSecretHash ?? null,
          redirectUrisJson: JSON.stringify(client.redirectUris),
          allowedScopesJson: JSON.stringify(client.allowedScopes),
          createdAt: writeIso(client.createdAt),
        },
      });
    },

    async getClient(clientId) {
      const row = await prisma.eristackOAuthProviderClient.findUnique({
        where: { clientId },
      });
      if (!row) return null;
      return {
        clientId: row.clientId,
        clientSecretHash: row.clientSecretHash ?? undefined,
        redirectUris: JSON.parse(row.redirectUrisJson) as string[],
        allowedScopes: JSON.parse(row.allowedScopesJson) as string[],
        createdAt: fromPrismaTimestamp(row.createdAt) ?? "",
      } satisfies RegisteredOAuthClient;
    },

    async saveAuthorizationCode(record) {
      await prisma.eristackOAuthProviderAuthorizationCode.create({
        data: {
          code: record.code,
          clientId: record.clientId,
          redirectUri: record.redirectUri,
          subject: record.subject,
          scopesJson: JSON.stringify(record.scopes),
          codeChallenge: record.codeChallenge,
          createdAt: writeIso(record.createdAt),
          expiresAt: writeIso(record.expiresAt),
        },
      });
    },

    async consumeAuthorizationCode(code) {
      return runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as OAuthPrismaClient;
        const row = await client.eristackOAuthProviderAuthorizationCode.findUnique({
          where: { code },
        });
        if (!row) return null;
        try {
          await client.eristackOAuthProviderAuthorizationCode.delete({ where: { code } });
        } catch (err) {
          if (isRecordNotFound(err)) return null;
          throw err;
        }
        const expiresAt = fromPrismaTimestamp(row.expiresAt);
        if (isoExpired(expiresAt)) return null;
        return {
          code: row.code,
          clientId: row.clientId,
          redirectUri: row.redirectUri,
          subject: row.subject,
          scopes: JSON.parse(row.scopesJson) as string[],
          codeChallenge: row.codeChallenge,
          createdAt: fromPrismaTimestamp(row.createdAt) ?? "",
          expiresAt: expiresAt ?? "",
        } satisfies AuthorizationCodeRecord;
      });
    },

    async saveAccessToken(record) {
      await prisma.eristackOAuthProviderAccessToken.create({
        data: {
          token: record.token,
          clientId: record.clientId,
          subject: record.subject,
          scopesJson: JSON.stringify(record.scopes),
          createdAt: writeIso(record.createdAt),
          expiresAt: writeIso(record.expiresAt),
        },
      });
    },

    async getAccessToken(token) {
      const row = await prisma.eristackOAuthProviderAccessToken.findUnique({
        where: { token },
      });
      if (!row) return null;
      const expiresAt = fromPrismaTimestamp(row.expiresAt);
      if (isoExpired(expiresAt)) return null;
      return {
        token: row.token,
        clientId: row.clientId,
        subject: row.subject,
        scopes: JSON.parse(row.scopesJson) as string[],
        createdAt: fromPrismaTimestamp(row.createdAt) ?? "",
        expiresAt: expiresAt ?? "",
      } satisfies IssuedAccessToken;
    },
  };
}