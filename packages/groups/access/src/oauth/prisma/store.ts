import {
  isRecordNotFound,
  runInTransaction,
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
  create(args: { data: EristackOAuthPendingLoginRow }): Promise<unknown>;
  findUnique(args: { where: { state: string } }): Promise<EristackOAuthPendingLoginRow | null>;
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
  create(args: { data: EristackOAuthProviderClientRow }): Promise<unknown>;
  findUnique(args: {
    where: { clientId: string };
  }): Promise<EristackOAuthProviderClientRow | null>;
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
  create(args: { data: EristackOAuthProviderAuthorizationCodeRow }): Promise<unknown>;
  findUnique(args: { where: { code: string } }): Promise<EristackOAuthProviderAuthorizationCodeRow | null>;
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
  create(args: { data: EristackOAuthProviderAccessTokenRow }): Promise<unknown>;
  findUnique(args: { where: { token: string } }): Promise<EristackOAuthProviderAccessTokenRow | null>;
};

export type OAuthPrismaClient = PrismaClientLike & {
  eristackOAuthPendingLogin: EristackOAuthPendingLoginDelegate;
  eristackOAuthProviderClient: EristackOAuthProviderClientDelegate;
  eristackOAuthProviderAuthorizationCode: EristackOAuthProviderAuthorizationCodeDelegate;
  eristackOAuthProviderAccessToken: EristackOAuthProviderAccessTokenDelegate;
};

function mapPendingRow(row: EristackOAuthPendingLoginRow): OAuthPendingLogin {
  return {
    state: row.state,
    provider: row.provider,
    codeVerifier: row.codeVerifier,
    redirectUri: row.redirectUri,
    scopes: row.scopes ?? undefined,
    metadata: row.metadataJson
      ? (JSON.parse(row.metadataJson) as Record<string, string>)
      : undefined,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
  };
}

export function createPrismaOAuthPendingStore(prisma: OAuthPrismaClient): OAuthPendingLoginStore {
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
          createdAt: pending.createdAt,
          expiresAt: pending.expiresAt,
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
        if (new Date(row.expiresAt).getTime() < Date.now()) return null;
        return mapPendingRow(row);
      });
    },
  };
}

export function createPrismaOAuthProviderStore(prisma: OAuthPrismaClient): OAuthProviderStore {
  return {
    async saveClient(client) {
      await prisma.eristackOAuthProviderClient.create({
        data: {
          clientId: client.clientId,
          clientSecretHash: client.clientSecretHash ?? null,
          redirectUrisJson: JSON.stringify(client.redirectUris),
          allowedScopesJson: JSON.stringify(client.allowedScopes),
          createdAt: client.createdAt,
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
        createdAt: row.createdAt,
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
          createdAt: record.createdAt,
          expiresAt: record.expiresAt,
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
        if (new Date(row.expiresAt).getTime() < Date.now()) return null;
        return {
          code: row.code,
          clientId: row.clientId,
          redirectUri: row.redirectUri,
          subject: row.subject,
          scopes: JSON.parse(row.scopesJson) as string[],
          codeChallenge: row.codeChallenge,
          createdAt: row.createdAt,
          expiresAt: row.expiresAt,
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
          createdAt: record.createdAt,
          expiresAt: record.expiresAt,
        },
      });
    },

    async getAccessToken(token) {
      const row = await prisma.eristackOAuthProviderAccessToken.findUnique({
        where: { token },
      });
      if (!row) return null;
      if (new Date(row.expiresAt).getTime() < Date.now()) return null;
      return {
        token: row.token,
        clientId: row.clientId,
        subject: row.subject,
        scopes: JSON.parse(row.scopesJson) as string[],
        createdAt: row.createdAt,
        expiresAt: row.expiresAt,
      } satisfies IssuedAccessToken;
    },
  };
}