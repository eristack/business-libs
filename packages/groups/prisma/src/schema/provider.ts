import { resolveAppDbDialect } from "../dialect.js";

export type PrismaFragmentProvider = "postgresql" | "sqlite";

export type ResolvePrismaSchemaProviderInput = {
  provider?: PrismaFragmentProvider;
  dialectEnv?: string;
  databaseUrlEnv?: string;
};

/**
 * Resolve postgresql vs sqlite for fragment paths. Explicit `provider` wins; else
 * APP_DB_DIALECT / DATABASE_URL via {@link resolveAppDbDialect}; else error.
 */
export function resolvePrismaSchemaProvider(
  input: ResolvePrismaSchemaProviderInput = {},
): PrismaFragmentProvider {
  if (input.provider) {
    return input.provider;
  }
  const dialectEnv = (input.dialectEnv ?? process.env.APP_DB_DIALECT ?? "").trim();
  const databaseUrlEnv = (input.databaseUrlEnv ?? process.env.DATABASE_URL ?? "").trim();
  if (!dialectEnv && !databaseUrlEnv) {
    throw new Error(
      'composePrismaSchema requires `provider` ("postgresql" | "sqlite") when APP_DB_DIALECT and DATABASE_URL are unset',
    );
  }
  return resolveAppDbDialect({ dialectEnv, databaseUrlEnv }) === "pgsql"
    ? "postgresql"
    : "sqlite";
}