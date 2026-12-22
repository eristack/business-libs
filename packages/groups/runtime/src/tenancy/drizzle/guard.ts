import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export class TenantMigrationError extends Error {
  readonly code = "TENANT_MIGRATION_UNSAFE";

  constructor(message: string) {
    super(message);
    this.name = "TenantMigrationError";
  }
}

function stripSqlComments(sql: string): string {
  const withoutBlock = sql.replace(/\/\*[\s\S]*?\*\//g, " ");
  return withoutBlock.replace(/--[^\n]*/g, " ");
}

/** Schema-qualified `public` (`"public"."x"` or `public.x`), not a bare identifier. */
const PUBLIC_QUALIFIED =
  /"public"\s*\.\s*"[^"]+"|(?:^|[^A-Za-z0-9_])public\s*\.\s*(?:"[^"]+"|[A-Za-z_][A-Za-z0-9_]*)/i;

export function assertMigrationsAreTenantSafe(migrationsFolder: string): void {
  if (!existsSync(migrationsFolder) || !statSync(migrationsFolder).isDirectory()) {
    throw new TenantMigrationError(
      `Tenant migrations folder is missing: ${migrationsFolder}`,
    );
  }

  const sqlFiles = readdirSync(migrationsFolder).filter((name) =>
    name.endsWith(".sql"),
  );
  if (sqlFiles.length === 0) {
    throw new TenantMigrationError(
      `Tenant migrations folder has no .sql files: ${migrationsFolder}`,
    );
  }

  for (const file of sqlFiles) {
    const raw = readFileSync(path.join(migrationsFolder, file), "utf8");
    const stripped = stripSqlComments(raw);
    if (PUBLIC_QUALIFIED.test(stripped)) {
      throw new TenantMigrationError(
        `Tenant migration ${file} references the public schema`,
      );
    }
  }
}
