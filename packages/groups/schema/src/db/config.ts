import type { DrizzleDialectId } from "./drizzle/types.js";
import type { IdColumnImport } from "./drizzle/types.js";
import type { PrismaProvider } from "./dialect.js";

export interface SchemaDrizzleOutput {
  readonly out: string;
  readonly dialects?: readonly DrizzleDialectId[];
  readonly idColumn?: IdColumnImport;
  readonly header?: string;
}

export interface SchemaPrismaOutput {
  /** Path template; `{provider}` is replaced with `postgresql` or `sqlite`. */
  readonly out: string;
  readonly providers?: readonly PrismaProvider[];
  readonly modelNames?: Readonly<Record<string, string>>;
  readonly header?: string;
}

export interface SchemaOutputEntry {
  readonly definition: string;
  readonly drizzle?: SchemaDrizzleOutput;
  readonly prisma?: SchemaPrismaOutput;
}

export interface SchemaKnownDifference {
  readonly table: string;
  readonly reason: string;
}

export interface SchemaConfigInput {
  readonly outputs: readonly SchemaOutputEntry[];
  /** Tables skipped entirely in Postgres parity (document intentional DDL gaps). */
  readonly knownDifferences?: readonly SchemaKnownDifference[];
}

export interface SchemaConfig extends SchemaConfigInput {
  readonly configDir: string;
  readonly configPath: string;
  readonly knownDifferences?: readonly SchemaKnownDifference[];
}

export function defineSchemaConfig(config: SchemaConfigInput): SchemaConfigInput {
  return config;
}