// "Follow a request": where a request goes in the app, step by step, and the code that does it.
// `scripts/check-cli-page.mjs` proves that every step finds its code in every app the CLI writes.
import type { App } from "./app.ts";
import type { Picks } from "./picks.ts";

export type NodeId =
  | "client"
  | "backseat"
  | "qa"
  | "google"
  | "inbox"
  | "partner"
  | "bank"
  | "operator"
  | "gateway"
  | "guards"
  | "documents"
  | "accounting"
  | "inventory"
  | "payments"
  | "messaging"
  | "files"
  | "signIn"
  | "roles"
  | "database"
  | "storage";

/** The first pattern that matches a line in the first matching file is the code of the step. */
type CodeRef = [file: RegExp, line: string | RegExp];

export type FlowStep = {
  id: string;
  at: NodeId;
  code?: CodeRef[];
  when?: (picks: Picks) => boolean;
};

export type Flow = {
  id: string;
  /** The part of the app it shows. */
  layer: string;
  route?: string;
  when: (picks: Picks) => boolean;
  steps: FlowStep[];
};

const react = (picks: Picks) => picks.frontend === "react";
const many = (picks: Picks) => picks.tenancy === "schema-per-tenant";
const abac = (picks: Picks) => picks.authorization === "rbac-abac";
const has = (module: string) => (picks: Picks) => picks.modules.includes(module);
const signsIn = (extra: string) => (picks: Picks) => picks.signIn.includes(extra);

const API = /^apps\/api\/src\/(app|documents\.controller|auth\.controller|tenant-context|core\.module)\.ts$/;
const tenant: FlowStep = {
  at: "guards",
  code: [
    [/^apps\/api\/src\/tenancy\.ts$/, "return createTenantResolver([fromSignedHeader("],
    [/^apps\/api\/src\/tenancy\.ts$/, "createTenantResolver(["],
  ],
  id: "tenant",
  when: many,
};
const write: FlowStep = {
  at: "guards",
  code: [
    [API, '@RequirePermission("documents.write")'],
    [API, "const requireDocumentsWrite"],
    [API, 'permission: "documents.write"'],
  ],
  id: "permission",
};

export const FLOWS: Flow[] = [
  {
    id: "signIn",
    layer: "base",
    route: "POST /auth/login",
    when: () => true,
    steps: [
      { at: "client", code: [[/pages\/login\.tsx$/, "await auth.login("]], id: "client" },
      tenant,
      {
        at: "guards",
        code: [[/^apps\/api\/src\/(app|auth-limit)\.ts$/, "createRateLimiter({"]],
        id: "limit",
      },
      { at: "signIn", code: [[/^apps\/api\/src\//, 'accessTokenTtl: "15m"']], id: "tokens" },
      {
        at: "database",
        code: [[/^apps\/api\/src\//, /store: create(Drizzle|Prisma)RefreshTokenStore\(/]],
        id: "stored",
      },
    ],
  },
  {
    id: "create",
    layer: "module-documents",
    route: "POST /documents",
    when: () => true,
    steps: [
      { at: "client", code: [[/^apps\/web\/src\/api\.ts$/, "createIdempotencyClientFetch({"]], id: "client" },
      tenant,
      write,
      {
        at: "documents",
        code: [[/^packages\/domain\/src\/documents\.ts$/, "export function calculateDocumentLine("]],
        id: "calculate",
      },
      { at: "database", code: [[API, /withTransaction\(|\$transaction\(/]], id: "transaction" },
      { at: "documents", code: [[API, 'messageType: "document.created"']], id: "outbox" },
    ],
  },
  {
    id: "submit",
    layer: "module-documents",
    route: "PATCH /documents/:id",
    when: () => true,
    steps: [
      { at: "client", code: [[/pages\/document-detail\.tsx$/, "expectedVersion: document.version"]], id: "client" },
      write,
      { at: "roles", code: [[API, "await authorizeDocumentPatch({"]], id: "rule", when: abac },
      {
        at: "documents",
        code: [[/^packages\/domain\/src\/documents\.ts$/, "draft: { cancel:"]],
        id: "status",
      },
      { at: "database", code: [[API, "throw new ConflictVersionError()"]], id: "version" },
    ],
  },
  {
    id: "post",
    layer: "module-accounting",
    route: "POST /documents/:id/post",
    when: has("accounting"),
    steps: [
      { at: "accounting", code: [[/accounting-http\.ts$/, "assertPublished(document.status)"]], id: "check" },
      {
        at: "accounting",
        code: [[/^packages\/domain\/src\/accounting\.ts$/, "export function invoicePostingPairs("]],
        id: "pairs",
      },
      { at: "database", code: [[/accounting-http\.ts$/, "for (const pair of pairs)"]], id: "chain" },
    ],
  },
  {
    id: "stock",
    layer: "module-inventory",
    route: "POST /inventory/issues",
    when: has("inventory"),
    steps: [
      { at: "inventory", code: [[/inventory-http\.ts$/, "qtyInBaseUnit(qty, unit, item.uom)"]], id: "unit" },
      { at: "inventory", code: [[/inventory-http\.ts$/, "assertQtyAvailable("]], id: "available" },
      {
        at: "inventory",
        code: [[/^packages\/domain\/src\/inventory\.ts$/, "export const COSTING_METHOD"]],
        id: "cost",
      },
      { at: "database", code: [[/inventory-http\.ts$/, 'entryType: "goods_issue"']], id: "chain" },
    ],
  },
  {
    id: "pay",
    layer: "module-payments",
    route: "POST /documents/:id/payments",
    when: has("payments"),
    steps: [
      { at: "payments", code: [[/payments-http\.ts$/, "assertSettlementFits(snapshot.outstanding, amount)"]], id: "fits" },
      { at: "bank", code: [[/payments-http\.ts$/, "await paymentManager.createIntent({"]], id: "intent" },
      { at: "payments", code: [[/stub-payment-driver\.ts$/, "verifyWebhook({"]], id: "webhook" },
      { at: "database", code: [[/payments-http\.ts$/, "await insertDocumentSettlement(tx, {"]], id: "settle" },
    ],
  },
  {
    id: "email",
    layer: "module-messaging",
    route: "POST /outbox/deliver",
    when: has("messaging"),
    steps: [
      { at: "documents", code: [[API, "await enqueuePublishedDocumentEmail({"]], id: "publish" },
      { at: "database", code: [[/messaging-http\.ts$/, "await txOutbox.enqueue({"]], id: "queue" },
      { at: "messaging", code: [[/messaging-http\.ts$/, "outbox.processBatch(50"]], id: "deliver" },
      { at: "inbox", code: [[/messaging-http\.ts$/, "await commsHub.send({"]], id: "send" },
    ],
  },
  {
    id: "attach",
    layer: "module-files",
    route: "POST /documents/:id/attachment",
    when: has("files"),
    steps: [
      { at: "files", code: [[/files-http\.ts$/, "createFileManagerRouter({"]], id: "ask" },
      { at: "storage", code: [[/files-http\.ts$/, "async presignPut({"]], id: "upload" },
      { at: "database", code: [[/files-http\.ts$/, "await patchDocumentAttachment(db, {"]], id: "link" },
    ],
  },
  {
    id: "google",
    layer: "oauth-client",
    route: "GET /oauth/:provider/login",
    when: signsIn("oauth-client"),
    steps: [
      { at: "signIn", code: [[/oauth-http\.ts$/, "createOAuthConsumer({"]], id: "start" },
      { at: "google", code: [[/oauth-http\.ts$/, "createGoogleOAuthDriver({ clientId"]], id: "consent" },
      { at: "database", code: [[/oauth-http\.ts$/, "insert(oauthIdentities)"], [/oauth-http\.ts$/, /oauthIdentit\w+\.create/]], id: "account" },
      { at: "signIn", code: [[/oauth-http\.ts$/, "jwtAuth.issueTokens({"]], id: "tokens" },
    ],
  },
  {
    id: "link",
    layer: "magic-link",
    route: "POST /auth/magic-link",
    when: signsIn("magic-link"),
    steps: [
      { at: "signIn", code: [[/magic-link-http\.ts$/, "randomBytes(24)"]], id: "token" },
      { at: "database", code: [[/magic-link-http\.ts$/, "tokenHash: hashMagicToken(token)"]], id: "hash" },
      { at: "inbox", code: [[/magic-link-http\.ts$/, 'subject: "Sign in"']], id: "mail" },
      { at: "signIn", code: [[/magic-link-http\.ts$/, "consumedAt: new Date()"]], id: "redeem" },
    ],
  },
  {
    id: "partner",
    layer: "api-keys",
    route: "GET /partner/ping",
    when: signsIn("api-keys"),
    steps: [
      { at: "partner", code: [[/api-keys-http\.ts$/, 'generateApiKey("esk")']], id: "key" },
      { at: "guards", code: [[/api-keys-http\.ts$/, "partnerLimiter = createRateLimiter("]], id: "limit" },
      { at: "signIn", code: [[/api-keys-http\.ts$/, "!verifyApiKey(presented"]], id: "verify" },
    ],
  },
  {
    id: "company",
    layer: "tenancy",
    route: "POST /admin/tenants",
    when: many,
    steps: [
      { at: "operator", code: [[/^apps\/api\/src\/(operator|tenants\.controller)\.ts$/, "timingSafeEqual(digest("]], id: "token" },
      { at: "database", code: [[/^apps\/api\/src\/(app|tenants\.controller)\.ts$/, "runtime.provision({"]], id: "schema" },
      { at: "roles", code: [[/^apps\/api\/src\//, 'await rbac.defineRole({']], id: "roles" },
    ],
  },
  {
    id: "browserOnly",
    layer: "buildorder-backseat-first",
    when: (picks) => react(picks) && picks.buildOrder === "backseat-first",
    steps: [
      { at: "client", code: [[/^apps\/web\/src\/data-source\.ts$/, "export function dataSource()"]], id: "switch" },
      { at: "backseat", code: [[/backseat\/fetch-shim\.ts$/, "isBackseatApiPath(url.pathname)"]], id: "catch" },
      { at: "backseat", code: [[/backseat\/documents\.ts$/, "const created = await createDocument("]], id: "domain" },
      { at: "backseat", code: [[/backseat\/engine\.ts$/, "createIndexedDbBackseatStore({"]], id: "keep" },
    ],
  },
];

export function flowsOf(picks: Picks): Flow[] {
  return FLOWS.filter((flow) => flow.when(picks)).map((flow) => ({
    ...flow,
    steps: flow.steps.filter((step) => !step.when || step.when(picks)),
  }));
}

export type Excerpt = { file: string; line: number; text: string };

const LINES = 7;

/** The lines of generated code a step points to. Null for steps an app without a web client has no code for. */
export function excerptOf(app: App, step: FlowStep): Excerpt | null {
  for (const [file, wanted] of step.code ?? []) {
    for (const [path, text] of Object.entries(app.files)) {
      if (!file.test(path) || path.endsWith(".test.ts")) continue;
      const lines = text.split("\n");
      const at = lines.findIndex((line) =>
        typeof wanted === "string" ? line.includes(wanted) : wanted.test(line),
      );
      if (at === -1) continue;
      // For a property, start at the call it belongs to.
      let start = at;
      const indentOf = (index: number) => lines[index]!.search(/\S/);
      if (/^\s*\w+: /.test(lines[at]!)) {
        while (start > 0 && (lines[start]!.trim() === "" || indentOf(start) >= indentOf(at))) start -= 1;
        if (at - start > LINES) start = at;
      }
      const slice = lines.slice(start, Math.max(start + LINES, at + 3));
      const indent = Math.min(...slice.filter(Boolean).map((line) => line.search(/\S/)));
      return { file: path, line: start + 1, text: slice.map((line) => line.slice(indent)).join("\n") };
    }
  }
  return null;
}
