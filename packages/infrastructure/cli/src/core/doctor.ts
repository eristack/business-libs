import { parseBlueprint } from "./blueprint.js";
import { contentHash, shouldSkipHashHeader, stripHashHeader } from "./hash.js";
import type { FileTree, StandardsDoc } from "./types.js";

export type DoctorSeverity = "error" | "warning" | "info";

export type DoctorFinding = {
  check: string;
  file: string;
  hint?: string;
  line: number;
  message: string;
  severity: DoctorSeverity;
  skill: string;
  standardId: string;
};

export type DoctorCatalog = {
  eristack: Record<string, string>;
};

export type DoctorInput = {
  catalog: DoctorCatalog;
  files: FileTree;
  fixHints?: boolean;
  standards: StandardsDoc;
};

export type DoctorReport = {
  errors: number;
  findings: DoctorFinding[];
  info: number;
  warnings: number;
};

export const DOCTOR_CHECKS = [
  "float-money",
  "memory-store-imports",
  "create-memory-production",
  "uuid-v7-ids",
  "generated-hash-mismatch",
  "eristack-json-mismatch",
  "post-idempotency",
  "patch-expected-version",
  "error-envelope-409",
  "missing-standard-packages",
  "catalog-ranges",
  "env-secrets",
  "layering",
  "i18n-and-testing",
  "operations",
  "document-lines",
  "document-numbering",
  "schema-first-tables",
  "auth-and-roles",
  "list-and-cache",
  "document-lifecycle",
  "optimistic-version-column",
] as const;

export type DoctorCheckId = (typeof DOCTOR_CHECKS)[number];

// Matches the field name anywhere inside an identifier so camelCase and snake_case
// names (totalAmount, unit_price, lineTotal, qtyOrdered) are caught, not only bare words.
const MONEY_FIELD =
  String.raw`\w*(?:amount|price|total|quantity|qty|cost|balance)\w*`;

const ALLOWED_MEMORY = new Set([
  "createMemoryBackseatStore",
  "createMemoryPaymentDriver",
  "createMemoryCommsDriver",
  "createMemoryOAuthIdpDriver",
]);

function skillFor(standards: StandardsDoc, standardId: string): string {
  const entry = standards.standards.find((item) => item.id === standardId);
  return entry?.skills[0] ?? "@eristack/cli#cli-init";
}

function isTestPath(filePath: string): boolean {
  return (
    /\.(test|spec)\.[cm]?[jt]sx?$/.test(filePath) ||
    filePath.includes("/tests/") ||
    filePath.includes("/qa/") ||
    filePath.endsWith(".test.ts") ||
    filePath.endsWith(".test.tsx")
  );
}

function isSourcePath(filePath: string): boolean {
  return /\.[cm]?[jt]sx?$/.test(filePath) || filePath.endsWith(".sql") || filePath.endsWith(".prisma");
}

function lineOf(content: string, index: number): number {
  return content.slice(0, Math.max(0, index)).split("\n").length;
}

function finding(
  standards: StandardsDoc,
  partial: Omit<DoctorFinding, "skill"> & { skill?: string },
  fixHints: boolean,
  hint: string,
): DoctorFinding {
  const skill = partial.skill ?? skillFor(standards, partial.standardId);
  const next: DoctorFinding = {
    check: partial.check,
    file: partial.file,
    line: partial.line,
    message: partial.message,
    severity: partial.severity,
    skill,
    standardId: partial.standardId,
  };
  if (fixHints) next.hint = hint;
  return next;
}

function eachFile(
  files: FileTree,
  visit: (filePath: string, content: string) => void,
): void {
  for (const filePath of Object.keys(files).sort()) {
    const content = files[filePath];
    if (content === undefined) continue;
    visit(filePath, content);
  }
}

function joined(files: FileTree): string {
  return Object.values(files).join("\n");
}

function hasPath(files: FileTree, prefix: string): boolean {
  return Object.keys(files).some(
    (filePath) => filePath === prefix || filePath.startsWith(`${prefix}/`),
  );
}

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content) as unknown;
  } catch {
    return null;
  }
}

function collectDeps(files: FileTree): Record<string, string> {
  const deps: Record<string, string> = {};
  eachFile(files, (filePath, content) => {
    if (!filePath.endsWith("package.json")) return;
    const parsed = parseJson(content);
    if (!parsed || typeof parsed !== "object") return;
    const doc = parsed as Record<string, unknown>;
    for (const field of ["dependencies", "devDependencies", "peerDependencies"]) {
      const block = doc[field];
      if (!block || typeof block !== "object" || Array.isArray(block)) continue;
      for (const [name, version] of Object.entries(block as Record<string, unknown>)) {
        if (typeof version === "string") deps[name] = version;
      }
    }
  });
  return deps;
}

function checkFloatMoney(
  input: DoctorInput,
  findings: DoctorFinding[],
): void {
  const callRe = new RegExp(
    String.raw`\b(?:Number|parseFloat)\s*\(\s*[^)]*?(?:${MONEY_FIELD})`,
    "gi",
  );
  const literalRe = new RegExp(
    String.raw`\b(?:${MONEY_FIELD})\s*:\s*-?\d+(?:\.\d+)?\b`,
    "gi",
  );
  const columnRe = /\b(?:real|doublePrecision|double|float)\s*\(/g;
  eachFile(input.files, (filePath, content) => {
    if (!isSourcePath(filePath) || isTestPath(filePath)) return;
    for (const match of content.matchAll(callRe)) {
      findings.push(
        finding(
          input.standards,
          {
            check: "float-money",
            file: filePath,
            line: lineOf(content, match.index ?? 0),
            message: `JS number conversion on a money/quantity field: ${match[0]}`,
            severity: "error",
            standardId: "multi-currency-money",
          },
          Boolean(input.fixHints),
          "Keep amounts as decimal strings and construct Money with Money.of / Money.ofMinor.",
        ),
      );
    }
    for (const match of content.matchAll(literalRe)) {
      findings.push(
        finding(
          input.standards,
          {
            check: "float-money",
            file: filePath,
            line: lineOf(content, match.index ?? 0),
            message: `Numeric literal in a money/quantity key: ${match[0]}`,
            severity: "error",
            standardId: "multi-currency-money",
          },
          Boolean(input.fixHints),
          "Write amount, price, total, and quantity values as strings.",
        ),
      );
    }
    if (
      filePath.includes("packages/db/") ||
      filePath.endsWith(".sql") ||
      filePath.endsWith(".prisma")
    ) {
      for (const match of content.matchAll(columnRe)) {
        findings.push(
          finding(
            input.standards,
            {
              check: "float-money",
              file: filePath,
              line: lineOf(content, match.index ?? 0),
              message: `Floating SQL column type ${match[0].replace(/\s*\($/, "")} is forbidden for amounts`,
              severity: "error",
              standardId: "multi-currency-money",
            },
            Boolean(input.fixHints),
            "Store amounts as text or numeric, never float/real/double.",
          ),
        );
      }
    }
  });
}

function memoryStoreNames(content: string): Array<{ name: string; index: number }> {
  const found: Array<{ name: string; index: number }> = [];
  const re = /\bcreateMemory[A-Za-z0-9]*Store\b/g;
  for (const match of content.matchAll(re)) {
    const name = match[0];
    if (ALLOWED_MEMORY.has(name)) continue;
    found.push({ index: match.index ?? 0, name });
  }
  return found;
}

function checkMemoryStoreImports(
  input: DoctorInput,
  findings: DoctorFinding[],
): void {
  eachFile(input.files, (filePath, content) => {
    if (!isSourcePath(filePath) || isTestPath(filePath)) return;
    const importRe =
      /import\s+(?:type\s+)?(?:[\s\S]*?)\s+from\s+["']([^"']+)["']/g;
    for (const match of content.matchAll(importRe)) {
      const clause = match[0];
      const spec = match[1] ?? "";
      const names = memoryStoreNames(clause);
      const testingStore =
        spec.includes("/testing") && /Store/.test(clause) && !clause.includes("createMemoryBackseatStore");
      if (names.length === 0 && !testingStore) continue;
      findings.push(
        finding(
          input.standards,
          {
            check: "memory-store-imports",
            file: filePath,
            line: lineOf(content, match.index ?? 0),
            message: `Memory store import in non-test code (${spec || names[0]?.name})`,
            severity: "error",
            standardId: "durable-by-default",
          },
          Boolean(input.fixHints),
          "Use the Drizzle or Prisma store on production paths; keep memory stores in tests.",
        ),
      );
    }
  });
}

function checkCreateMemoryProduction(
  input: DoctorInput,
  findings: DoctorFinding[],
): void {
  eachFile(input.files, (filePath, content) => {
    if (!isSourcePath(filePath) || isTestPath(filePath)) return;
    const re = /\b(createMemory[A-Za-z0-9]*)\s*\(/g;
    for (const match of content.matchAll(re)) {
      const name = match[1] ?? "";
      if (ALLOWED_MEMORY.has(name)) continue;
      if (name.endsWith("Driver") || name.endsWith("IdpDriver")) continue;
      findings.push(
        finding(
          input.standards,
          {
            check: "create-memory-production",
            file: filePath,
            line: lineOf(content, match.index ?? 0),
            message: `${name}() on a production path`,
            severity: "error",
            standardId: "durable-by-default",
          },
          Boolean(input.fixHints),
          "Replace the memory factory with the durable ORM store.",
        ),
      );
    }
  });
}

function checkUuidV7(input: DoctorInput, findings: DoctorFinding[]): void {
  const banned =
    /\b(?:serial|bigserial)\s*\(|GENERATED\s+AS\s+IDENTITY|gen_random_uuid\s*\(|integer\(\s*["']id["']\s*\)\.primaryKey/gi;
  let sawGeneratedId = false;
  let sawSchema = false;
  eachFile(input.files, (filePath, content) => {
    if (!isSourcePath(filePath) || isTestPath(filePath)) return;
    if (
      filePath.includes("packages/db/") ||
      filePath.endsWith(".sql") ||
      filePath.endsWith(".prisma") ||
      filePath.endsWith(".schema.ts")
    ) {
      sawSchema = true;
      if (
        content.includes("entityIdColumn") ||
        content.includes("uuid(7)") ||
        content.includes("id().primaryKey()")
      ) {
        sawGeneratedId = true;
      }
    }
    for (const match of content.matchAll(banned)) {
      findings.push(
        finding(
          input.standards,
          {
            check: "uuid-v7-ids",
            file: filePath,
            line: lineOf(content, match.index ?? 0),
            message: `Forbidden surrogate id default: ${match[0]}`,
            severity: "error",
            standardId: "uuid-v7-ids",
          },
          Boolean(input.fixHints),
          "Use entityIdColumn / uuid(7) for library-generated ids and text for app-supplied ids.",
        ),
      );
    }
  });
  if (sawSchema && !sawGeneratedId) {
    findings.push(
      finding(
        input.standards,
        {
          check: "uuid-v7-ids",
          file: "packages/db",
          line: 1,
          message: "Generated tables are missing UUID v7 ids (entityIdColumn or uuid(7))",
          severity: "error",
          standardId: "uuid-v7-ids",
        },
        Boolean(input.fixHints),
        "Load @eristack/primitives#entity-id-core and use entityIdColumn for generated primary keys.",
      ),
    );
  }
}

function checkGeneratedHash(input: DoctorInput, findings: DoctorFinding[]): void {
  eachFile(input.files, (filePath, content) => {
    if (filePath.endsWith(".json") || shouldSkipHashHeader(filePath)) return;
    const stripped = stripHashHeader(content);
    if (!stripped.hash) return;
    const actual = contentHash(stripped.body);
    if (actual === stripped.hash) return;
    findings.push(
      finding(
        input.standards,
        {
          check: "generated-hash-mismatch",
          file: filePath,
          line: 1,
          message: `Ownership hash mismatch; file was edited after generation (layer ${stripped.layerId ?? "unknown"})`,
          severity: "info",
          standardId: "schema-first-tables",
          skill: "@eristack/cli#cli-init",
        },
        Boolean(input.fixHints),
        "Hand edits are allowed; doctor reports them so upgrade will not overwrite this file.",
      ),
    );
  });
}

function checkBlueprintMatch(input: DoctorInput, findings: DoctorFinding[]): void {
  const raw = input.files["eristack.json"];
  if (!raw) {
    findings.push(
      finding(
        input.standards,
        {
          check: "eristack-json-mismatch",
          file: "eristack.json",
          line: 1,
          message: "eristack.json is missing",
          severity: "error",
          standardId: "layering",
          skill: "@eristack/cli#cli-init",
        },
        Boolean(input.fixHints),
        "Restore eristack.json from the answers used at init.",
      ),
    );
    return;
  }
  let blueprint;
  try {
    blueprint = parseBlueprint(raw);
  } catch {
    findings.push(
      finding(
        input.standards,
        {
          check: "eristack-json-mismatch",
          file: "eristack.json",
          line: 1,
          message: "eristack.json is not valid JSON",
          severity: "error",
          standardId: "layering",
          skill: "@eristack/cli#cli-init",
        },
        Boolean(input.fixHints),
        "Fix eristack.json so it matches the generated blueprint shape.",
      ),
    );
    return;
  }
  const answers = blueprint.answers;
  const files = input.files;
  const mismatches: Array<{ message: string; file: string }> = [];
  if (answers.frontend === "react" && !hasPath(files, "apps/web")) {
    mismatches.push({ file: "apps/web", message: "answers.frontend is react but apps/web is missing" });
  }
  if (answers.frontend === "api-only" && hasPath(files, "apps/web")) {
    mismatches.push({ file: "apps/web", message: "answers.frontend is api-only but apps/web is present" });
  }
  if (answers.http === "nest" && !files["apps/api/src/app.module.ts"]) {
    mismatches.push({
      file: "apps/api/src/app.module.ts",
      message: "answers.http is nest but apps/api/src/app.module.ts is missing",
    });
  }
  if (answers.http === "express" && files["apps/api/src/app.module.ts"]) {
    mismatches.push({
      file: "apps/api/src/app.module.ts",
      message: "answers.http is express but Nest app.module.ts is present",
    });
  }
  if (answers.http === "express" && !files["apps/api/src/app.ts"]) {
    mismatches.push({
      file: "apps/api/src/app.ts",
      message: "answers.http is express but apps/api/src/app.ts is missing",
    });
  }
  const dbText = joined(
    Object.fromEntries(
      Object.entries(files).filter(([filePath]) => filePath.startsWith("packages/db/")),
    ),
  );
  if (answers.orm.primary === "drizzle" && !dbText.includes("openDrizzle") && !dbText.includes("drizzle")) {
    mismatches.push({
      file: "packages/db",
      message: "answers.orm.primary is drizzle but packages/db has no Drizzle boot",
    });
  }
  if (answers.orm.primary === "prisma" && !dbText.includes("prisma") && !dbText.includes("openPrisma")) {
    mismatches.push({
      file: "packages/db",
      message: "answers.orm.primary is prisma but packages/db has no Prisma boot",
    });
  }
  if (answers.tenancy.mode === "schema-per-tenant" && !joined(files).includes("tenancy")) {
    mismatches.push({
      file: "apps/api",
      message: "answers.tenancy.mode is schema-per-tenant but tenancy wiring is missing",
    });
  }
  if (answers.tenancy.gateway === "vercel" && !hasPath(files, "apps/gateway")) {
    mismatches.push({
      file: "apps/gateway",
      message: "answers.tenancy.gateway is vercel but apps/gateway is missing",
    });
  }
  if (answers.modules.includes("inventory") && !joined(files).includes("inventory")) {
    mismatches.push({
      file: "packages/domain",
      message: "answers.modules includes inventory but inventory files are missing",
    });
  }
  if (answers.modules.includes("accounting") && !joined(files).includes("accounting")) {
    mismatches.push({
      file: "packages/domain",
      message: "answers.modules includes accounting but accounting files are missing",
    });
  }
  if (answers.modules.includes("payments") && !joined(files).includes("payment")) {
    mismatches.push({
      file: "packages/domain",
      message: "answers.modules includes payments but payment files are missing",
    });
  }
  if (answers.buildOrder === "backseat-first" && !joined(files).includes("backseat")) {
    mismatches.push({
      file: "apps/web",
      message: "answers.buildOrder is backseat-first but Backseat files are missing",
    });
  }
  if (answers.authorization === "rbac-abac" && !joined(files).includes("createAbac") && !joined(files).includes("/abac")) {
    mismatches.push({
      file: "apps/api",
      message: "answers.authorization is rbac-abac but ABAC wiring is missing",
    });
  }
  if (answers.qa === "playwright" && !files["apps/web/playwright.config.ts"]) {
    mismatches.push({
      file: "apps/web/playwright.config.ts",
      message: "answers.qa is playwright but apps/web/playwright.config.ts is missing",
    });
  }
  for (const layer of blueprint.installed) {
    if (layer === "frontend-react" && !hasPath(files, "apps/web")) {
      mismatches.push({ file: "apps/web", message: "installed includes frontend-react but apps/web is missing" });
    }
    if (layer === "http-nest" && !files["apps/api/src/app.module.ts"]) {
      mismatches.push({
        file: "apps/api/src/app.module.ts",
        message: "installed includes http-nest but app.module.ts is missing",
      });
    }
  }
  for (const item of mismatches) {
    findings.push(
      finding(
        input.standards,
        {
          check: "eristack-json-mismatch",
          file: item.file,
          line: 1,
          message: item.message,
          severity: "error",
          standardId: "layering",
          skill: "@eristack/cli#cli-init",
        },
        Boolean(input.fixHints),
        "Regenerate from eristack.json answers, or update eristack.json to match the files on disk.",
      ),
    );
  }
}

function routeNeedsIdempotency(route: string): boolean {
  return (
    route.includes("documents") ||
    route.includes("inventory/receipts") ||
    route.includes("inventory/issues") ||
    route.includes("/payments")
  );
}

function fileHasIdempotency(content: string): boolean {
  return (
    content.includes("Idempotency-Key") ||
    content.includes("idempotency-key") ||
    content.includes("wrapIdempotentHandler") ||
    content.includes("AppIdempotencyInterceptor") ||
    content.includes("idempotencyGuard")
  );
}

function checkPostIdempotency(input: DoctorInput, findings: DoctorFinding[]): void {
  const routeRe =
    /(?:app\.post\(\s*|@Post\(\s*)["'`]([^"'`]+)["'`]/g;
  eachFile(input.files, (filePath, content) => {
    if (!isSourcePath(filePath) || isTestPath(filePath)) return;
    if (!filePath.includes("apps/api/") && !filePath.includes("apps/web/")) return;
    for (const match of content.matchAll(routeRe)) {
      const route = match[1] ?? "";
      if (!routeNeedsIdempotency(route)) continue;
      const window = content.slice(match.index ?? 0, (match.index ?? 0) + 800);
      if (fileHasIdempotency(window) || fileHasIdempotency(content)) continue;
      findings.push(
        finding(
          input.standards,
          {
            check: "post-idempotency",
            file: filePath,
            line: lineOf(content, match.index ?? 0),
            message: `POST ${route} has no Idempotency-Key handling`,
            severity: "error",
            standardId: "idempotent-writes",
          },
          Boolean(input.fixHints),
          "Wrap the handler with wrapIdempotentHandler (or the Nest interceptor) and require Idempotency-Key.",
        ),
      );
    }
  });
}

function checkPatchVersion(input: DoctorInput, findings: DoctorFinding[]): void {
  const routeRe =
    /(?:app\.patch\(\s*|@Patch\(\s*)["'`]([^"'`]+)["'`]/g;
  eachFile(input.files, (filePath, content) => {
    if (!isSourcePath(filePath) || isTestPath(filePath)) return;
    for (const match of content.matchAll(routeRe)) {
      const route = match[1] ?? "";
      if (!route.includes("documents")) continue;
      if (content.includes("expectedVersion")) continue;
      findings.push(
        finding(
          input.standards,
          {
            check: "patch-expected-version",
            file: filePath,
            line: lineOf(content, match.index ?? 0),
            message: `PATCH ${route} does not read expectedVersion`,
            severity: "error",
            standardId: "optimistic-locking",
          },
          Boolean(input.fixHints),
          "Require expectedVersion on PATCH and return 409 CONFLICT_VERSION on mismatch.",
        ),
      );
    }
  });
}

function checkErrorEnvelope(input: DoctorInput, findings: DoctorFinding[]): void {
  eachFile(input.files, (filePath, content) => {
    if (!isSourcePath(filePath) || isTestPath(filePath)) return;
    const re = /(?:status\(\s*409\s*\)|status:\s*409)/g;
    for (const match of content.matchAll(re)) {
      const start = match.index ?? 0;
      const window = content.slice(start, start + 280);
      if (window.includes("error") && window.includes("code")) continue;
      if (window.includes("sendError") || window.includes("versionConflict")) continue;
      if (window.includes("mapDomainError")) continue;
      findings.push(
        finding(
          input.standards,
          {
            check: "error-envelope-409",
            file: filePath,
            line: lineOf(content, start),
            message: "409 response bypasses the { error: { code, message } } envelope",
            severity: "error",
            standardId: "error-envelope",
          },
          Boolean(input.fixHints),
          "Return { error: { code, message } } with CONFLICT_VERSION, POLICY_DENIED, BUSINESS_POLICY_DENIED, or STALE_EPOCH.",
        ),
      );
    }
  });
}

function requiredPackages(files: FileTree): string[] {
  const required = new Set([
    "@eristack/primitives",
    "@eristack/access",
    "@eristack/business",
    "@eristack/runtime",
    "@eristack/schema",
    "@eristack/iso-3166",
  ]);
  const raw = files["eristack.json"];
  if (raw) {
    try {
      const blueprint = parseBlueprint(raw);
      if (blueprint.answers.orm.primary === "prisma" || blueprint.answers.orm.sibling === "other") {
        required.add("@eristack/prisma");
      }
      if (blueprint.answers.orm.primary === "drizzle" || blueprint.answers.orm.sibling === "other") {
        required.add("@eristack/drizzle");
      }
      if (blueprint.answers.modules.includes("payments")) required.add("@eristack/payments");
      if (blueprint.answers.signIn.includes("magic-link")) required.add("@eristack/messaging");
      if (blueprint.answers.frontend === "react") required.add("@eristack/ui");
      if (blueprint.answers.buildOrder === "backseat-first") required.add("@eristack/backseat");
    } catch {
      // blueprint check reports parse errors
    }
  } else {
    const text = joined(files);
    if (text.includes("openDrizzle") || text.includes("@eristack/drizzle")) {
      required.add("@eristack/drizzle");
    }
    if (text.includes("openPrisma") || text.includes("@eristack/prisma")) {
      required.add("@eristack/prisma");
    }
  }
  return [...required].sort();
}

function checkMissingPackages(input: DoctorInput, findings: DoctorFinding[]): void {
  const deps = collectDeps(input.files);
  for (const name of requiredPackages(input.files)) {
    if (deps[name]) continue;
    findings.push(
      finding(
        input.standards,
        {
          check: "missing-standard-packages",
          file: "package.json",
          line: 1,
          message: `Missing standard package ${name}`,
          severity: "error",
          standardId: "durable-by-default",
          skill: "@eristack/ai-knowledge#stack-defaults",
        },
        Boolean(input.fixHints),
        `Add ${name} to the generated package.json files at the catalog range.`,
      ),
    );
  }
}

function allowedRange(version: string, pinned: string | undefined): boolean {
  if (version === pinned) return true;
  if (version.startsWith("workspace:")) return true;
  if (version.startsWith("link:")) return true;
  if (version.startsWith("file:")) return true;
  return false;
}

function checkCatalogRanges(input: DoctorInput, findings: DoctorFinding[]): void {
  eachFile(input.files, (filePath, content) => {
    if (!filePath.endsWith("package.json")) return;
    const parsed = parseJson(content);
    if (!parsed || typeof parsed !== "object") return;
    const doc = parsed as Record<string, unknown>;
    for (const field of ["dependencies", "devDependencies", "peerDependencies"]) {
      const block = doc[field];
      if (!block || typeof block !== "object" || Array.isArray(block)) continue;
      for (const [name, version] of Object.entries(block as Record<string, unknown>)) {
        if (!name.startsWith("@eristack/") || typeof version !== "string") continue;
        const pinned = input.catalog.eristack[name];
        if (allowedRange(version, pinned)) continue;
        findings.push(
          finding(
            input.standards,
            {
              check: "catalog-ranges",
              file: filePath,
              line: 1,
              message: `${name} range ${version} is outside the CLI catalog${pinned ? ` (${pinned})` : ""}`,
              severity: "error",
              standardId: "i18n-and-testing",
              skill: "@eristack/ai-knowledge#dev-conventions",
            },
            Boolean(input.fixHints),
            `Pin ${name} to the catalog range from this CLI release.`,
          ),
        );
      }
    }
  });
}

function checkEnvSecrets(input: DoctorInput, findings: DoctorFinding[]): void {
  const secretKey = /(SECRET|PASSWORD|TOKEN|API_KEY|PRIVATE_KEY|PEPPER)/i;
  eachFile(input.files, (filePath, content) => {
    const base = filePath.split("/").pop() ?? filePath;
    if (base !== ".env" && !base.startsWith(".env.")) return;
    if (base === ".env.example" || base.endsWith(".example")) return;
    const lines = content.split("\n");
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) return;
      const eq = trimmed.indexOf("=");
      if (eq === -1) return;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!secretKey.test(key) || value.length === 0) return;
      findings.push(
        finding(
          input.standards,
          {
            check: "env-secrets",
            file: filePath,
            line: index + 1,
            message: `Committed secret ${key} in ${base}`,
            severity: "error",
            standardId: "auth-and-roles",
          },
          Boolean(input.fixHints),
          "Remove the secret from git, keep it in an uncommitted .env, and leave .env.example empty.",
        ),
      );
    });
  });
}

function checkLayering(input: DoctorInput, findings: DoctorFinding[]): void {
  for (const dir of ["apps/api", "packages/domain", "packages/db", "packages/contracts"]) {
    if (hasPath(input.files, dir)) continue;
    findings.push(
      finding(
        input.standards,
        {
          check: "layering",
          file: dir,
          line: 1,
          message: `Missing required path ${dir}`,
          severity: "error",
          standardId: "layering",
        },
        Boolean(input.fixHints),
        "Keep the generated monorepo shape: apps/api, packages/domain, packages/db, packages/contracts.",
      ),
    );
  }
  eachFile(input.files, (filePath, content) => {
    if (!filePath.startsWith("packages/domain/") || !isSourcePath(filePath) || isTestPath(filePath)) {
      return;
    }
    const banned = content.match(
      /from\s+["'](?:express|@nestjs\/[^"']+|react|react-dom)["']/,
    );
    if (!banned) return;
    findings.push(
      finding(
        input.standards,
        {
          check: "layering",
          file: filePath,
          line: lineOf(content, banned.index ?? 0),
          message: "packages/domain imports a presentation framework",
          severity: "error",
          standardId: "layering",
        },
        Boolean(input.fixHints),
        "Keep Express, Nest, and React in apps/*; domain stays framework-free.",
      ),
    );
  });
}

function catalogKeys(content: string): string[] | null {
  const parsed = parseJson(content);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  return Object.keys(parsed as Record<string, unknown>).sort();
}

function checkI18n(input: DoctorInput, findings: DoctorFinding[]): void {
  const en = input.files["locales/en.json"];
  const id = input.files["locales/id.json"];
  if (!en || !id) {
    findings.push(
      finding(
        input.standards,
        {
          check: "i18n-and-testing",
          file: !en ? "locales/en.json" : "locales/id.json",
          line: 1,
          message: "locales/en.json and locales/id.json are required",
          severity: "error",
          standardId: "i18n-and-testing",
        },
        Boolean(input.fixHints),
        "Ship English and Indonesian catalogs with matching keys.",
      ),
    );
  } else {
    const enKeys = catalogKeys(en);
    const idKeys = catalogKeys(id);
    if (!enKeys || !idKeys || enKeys.join("\0") !== idKeys.join("\0")) {
      findings.push(
        finding(
          input.standards,
          {
            check: "i18n-and-testing",
            file: "locales/id.json",
            line: 1,
            message: "en and id catalogs do not have matching keys",
            severity: "error",
            standardId: "i18n-and-testing",
          },
          Boolean(input.fixHints),
          "Keep locales/en.json and locales/id.json keys identical.",
        ),
      );
    }
  }
  const scripts = joined(
    Object.fromEntries(
      Object.entries(input.files).filter(([filePath]) => filePath.endsWith("package.json")),
    ),
  );
  if (!scripts.includes("vitest")) {
    findings.push(
      finding(
        input.standards,
        {
          check: "i18n-and-testing",
          file: "package.json",
          line: 1,
          message: "vitest is missing from package scripts",
          severity: "error",
          standardId: "i18n-and-testing",
        },
        Boolean(input.fixHints),
        "Keep Vitest as the unit test runner.",
      ),
    );
  }
  if (!input.files[".github/workflows/ci.yml"]) {
    findings.push(
      finding(
        input.standards,
        {
          check: "i18n-and-testing",
          file: ".github/workflows/ci.yml",
          line: 1,
          message: "Generated CI workflow is missing",
          severity: "error",
          standardId: "i18n-and-testing",
        },
        Boolean(input.fixHints),
        "Restore .github/workflows/ci.yml from the base layer.",
      ),
    );
  }
}

function checkOperations(input: DoctorInput, findings: DoctorFinding[]): void {
  const api = joined(
    Object.fromEntries(
      Object.entries(input.files).filter(([filePath]) => filePath.startsWith("apps/api/")),
    ),
  );
  if (!api) return;
  const missing: string[] = [];
  if (!api.includes("/health") && !api.includes('"health"') && !api.includes("HealthController")) {
    missing.push("/health");
  }
  if (!api.includes("createHealthRegistry")) missing.push("createHealthRegistry");
  if (!api.includes("createRateLimiter")) missing.push("createRateLimiter");
  if (!api.includes("createLogger") && !api.includes("LoggerModule")) missing.push("createLogger");
  for (const item of missing) {
    findings.push(
      finding(
        input.standards,
        {
          check: "operations",
          file: "apps/api",
          line: 1,
          message: `API is missing ${item}`,
          severity: "error",
          standardId: "operations",
        },
        Boolean(input.fixHints),
        "Wire createLogger, createHealthRegistry with a DB ping, and createRateLimiter on the API.",
      ),
    );
  }
}

function requireApiToken(
  input: DoctorInput,
  findings: DoctorFinding[],
  check: DoctorCheckId,
  standardId: string,
  token: string,
  message: string,
  hint: string,
): void {
  const text = joined(input.files);
  if (text.includes(token)) return;
  findings.push(
    finding(
      input.standards,
      {
        check,
        file: "apps/api",
        line: 1,
        message,
        severity: "error",
        standardId,
      },
      Boolean(input.fixHints),
      hint,
    ),
  );
}

function hasDocuments(files: FileTree): boolean {
  return (
    joined(files).includes("documents") ||
    Object.keys(files).some((filePath) => filePath.includes("documents"))
  );
}

function checkDocumentLines(input: DoctorInput, findings: DoctorFinding[]): void {
  if (!hasDocuments(input.files)) return;
  requireApiToken(
    input,
    findings,
    "document-lines",
    "document-lines",
    "calculateLine",
    "Document lines must use calculateLine / patchLine",
    "Call calculateLine from @eristack/business/qups on form recalc and before persist.",
  );
}

function checkDocumentNumbering(input: DoctorInput, findings: DoctorFinding[]): void {
  if (!hasDocuments(input.files)) return;
  requireApiToken(
    input,
    findings,
    "document-numbering",
    "document-numbering",
    "createDocNumber",
    "Document numbers must come from createDocNumber",
    "Allocate numbers with createDocNumber and SequenceStore inside the insert transaction.",
  );
}

function checkSchemaFirst(input: DoctorInput, findings: DoctorFinding[]): void {
  const hasSchema = Object.keys(input.files).some(
    (filePath) => filePath.includes("packages/db/schema/") && filePath.endsWith(".schema.ts"),
  );
  if (!hasSchema) {
    findings.push(
      finding(
        input.standards,
        {
          check: "schema-first-tables",
          file: "packages/db/schema",
          line: 1,
          message: "packages/db/schema/*.schema.ts is missing",
          severity: "error",
          standardId: "schema-first-tables",
        },
        Boolean(input.fixHints),
        "Define tables with defineTable and generate Drizzle/Prisma output with eristack-schema.",
      ),
    );
  }
  const scripts = joined(
    Object.fromEntries(
      Object.entries(input.files).filter(([filePath]) => filePath.endsWith("package.json")),
    ),
  );
  if (!scripts.includes("eristack-schema check") && !scripts.includes("schema:check")) {
    findings.push(
      finding(
        input.standards,
        {
          check: "schema-first-tables",
          file: "package.json",
          line: 1,
          message: "eristack-schema check is missing from package scripts",
          severity: "error",
          standardId: "schema-first-tables",
        },
        Boolean(input.fixHints),
        "Add schema:check that runs eristack-schema check.",
      ),
    );
  }
}

function checkAuthRoles(input: DoctorInput, findings: DoctorFinding[]): void {
  const text = joined(input.files);
  if (!text.includes("createJwtAuth")) {
    findings.push(
      finding(
        input.standards,
        {
          check: "auth-and-roles",
          file: "apps/api",
          line: 1,
          message: "createJwtAuth is missing",
          severity: "error",
          standardId: "auth-and-roles",
        },
        Boolean(input.fixHints),
        "Sign-in uses jwt-auth with refresh rotation; credentials hang off app users.",
      ),
    );
  }
  if (!text.includes("createRbac")) {
    findings.push(
      finding(
        input.standards,
        {
          check: "auth-and-roles",
          file: "apps/api",
          line: 1,
          message: "createRbac is missing",
          severity: "error",
          standardId: "auth-and-roles",
        },
        Boolean(input.fixHints),
        "Authorization starts with createRbac and a durable store.",
      ),
    );
  }
}

function checkListCache(input: DoctorInput, findings: DoctorFinding[]): void {
  const text = joined(input.files);
  if (text.includes("executeDrizzleList") || text.includes("executePrismaList")) return;
  findings.push(
    finding(
      input.standards,
      {
        check: "list-and-cache",
        file: "apps/api",
        line: 1,
        message: "List handlers must use executeDrizzleList or executePrismaList",
        severity: "error",
        standardId: "list-and-cache",
      },
      Boolean(input.fixHints),
      "Filter, sort, and page on the server with data-grid adapters.",
    ),
  );
}

function checkLifecycle(input: DoctorInput, findings: DoctorFinding[]): void {
  if (!hasDocuments(input.files)) return;
  const text = joined(input.files);
  if (
    text.includes("createPbac") ||
    text.includes("pbac.authorize") ||
    text.includes("publicationGraph") ||
    text.includes("createDocumentPbac")
  ) {
    return;
  }
  findings.push(
    finding(
      input.standards,
      {
        check: "document-lifecycle",
        file: "packages/domain",
        line: 1,
        message: "Document status transitions must go through pbac / doc-transitions",
        severity: "error",
        standardId: "document-lifecycle",
      },
      Boolean(input.fixHints),
      "Register publicationGraph (or another doc-transitions preset) and call pbac.authorize.",
    ),
  );
}

function checkVersionColumn(input: DoctorInput, findings: DoctorFinding[]): void {
  const schema = Object.entries(input.files)
    .filter(
      ([filePath]) =>
        filePath.includes("packages/db/") &&
        (filePath.endsWith(".schema.ts") ||
          filePath.endsWith(".generated.ts") ||
          filePath.endsWith(".prisma") ||
          filePath.endsWith("schema.ts")),
    )
    .map(([, content]) => content)
    .join("\n");
  if (!schema.includes("documents") && !schema.includes("Documents")) return;
  if (/\bversion\b/.test(schema)) return;
  findings.push(
    finding(
      input.standards,
      {
        check: "optimistic-version-column",
        file: "packages/db",
        line: 1,
        message: "Mutable documents are missing an integer version column",
        severity: "error",
        standardId: "optimistic-locking",
      },
      Boolean(input.fixHints),
      "Add version starting at 1; PATCH sends expectedVersion.",
    ),
  );
}

export function runDoctor(input: DoctorInput): DoctorReport {
  const findings: DoctorFinding[] = [];
  checkFloatMoney(input, findings);
  checkMemoryStoreImports(input, findings);
  checkCreateMemoryProduction(input, findings);
  checkUuidV7(input, findings);
  checkGeneratedHash(input, findings);
  checkBlueprintMatch(input, findings);
  checkPostIdempotency(input, findings);
  checkPatchVersion(input, findings);
  checkErrorEnvelope(input, findings);
  checkMissingPackages(input, findings);
  checkCatalogRanges(input, findings);
  checkEnvSecrets(input, findings);
  checkLayering(input, findings);
  checkI18n(input, findings);
  checkOperations(input, findings);
  checkDocumentLines(input, findings);
  checkDocumentNumbering(input, findings);
  checkSchemaFirst(input, findings);
  checkAuthRoles(input, findings);
  checkListCache(input, findings);
  checkLifecycle(input, findings);
  checkVersionColumn(input, findings);

  findings.sort((a, b) => {
    const severityRank = { error: 0, warning: 1, info: 2 };
    return (
      severityRank[a.severity] - severityRank[b.severity] ||
      a.file.localeCompare(b.file) ||
      a.line - b.line ||
      a.check.localeCompare(b.check)
    );
  });

  return {
    errors: findings.filter((item) => item.severity === "error").length,
    findings,
    info: findings.filter((item) => item.severity === "info").length,
    warnings: findings.filter((item) => item.severity === "warning").length,
  };
}

export function doctorExitCode(report: DoctorReport): number {
  return report.errors > 0 ? 1 : 0;
}

export function renderDoctorText(report: DoctorReport): string {
  if (report.findings.length === 0) return "doctor: no findings\n";
  const lines = report.findings.map((item) => {
    const hint = item.hint ? ` hint=${item.hint}` : "";
    return `${item.severity} ${item.standardId} ${item.file}:${item.line} ${item.message} skill=${item.skill}${hint}`;
  });
  lines.push(
    `errors=${report.errors} warnings=${report.warnings} info=${report.info}`,
  );
  return `${lines.join("\n")}\n`;
}
