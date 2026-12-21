export type DefineEristackPrismaConfigOptions = {
  schemaFolder: string;
  /** Read at call time when omitted. */
  url?: string;
  urlEnv?: string;
};

/**
 * Plain object for app `prisma.config.ts` — pair with `defineConfig` from `prisma/config`.
 */
export function defineEristackPrismaConfig(options: DefineEristackPrismaConfigOptions) {
  const urlEnv = options.urlEnv ?? "DATABASE_URL";
  return {
    schema: options.schemaFolder,
    datasource: {
      url: options.url ?? process.env[urlEnv] ?? "",
    },
  } as const;
}

export function eristackTestSqliteConfig(
  schemaFolder: string,
  url = "file:./data/test.sqlite",
) {
  return defineEristackPrismaConfig({
    schemaFolder,
    url: process.env.SQLITE_URL ?? url,
    urlEnv: "SQLITE_URL",
  });
}

export function eristackProdPostgresConfig(schemaFolder: string) {
  return defineEristackPrismaConfig({
    schemaFolder,
    urlEnv: "DATABASE_URL",
  });
}