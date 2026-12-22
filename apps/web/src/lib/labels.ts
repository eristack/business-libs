/**
 * Hand-written display names. Never derive these from slugs: acronyms, product
 * names and punctuation (AI, UI, ISO 3166, UN/LOCODE) cannot be inferred.
 * `scripts/check-labels.mjs` fails when a package, layer or docs folder has no entry.
 */

export const PACKAGE_TITLES: Record<string, string> = {
  access: "Access",
  "ai-knowledge": "AI Knowledge",
  "ai-ticket-generator": "AI Ticket Generator",
  backseat: "Backseat",
  business: "Business",
  cli: "CLI",
  "create-eristack": "Create Eristack",
  drizzle: "Drizzle",
  files: "Files",
  "id-wilayah": "ID Wilayah",
  "iso-3166": "ISO 3166",
  "local-monorepo-versioning": "Local Monorepo Versioning",
  messaging: "Messaging",
  payments: "Payments",
  primitives: "Primitives",
  prisma: "Prisma",
  qa: "QA",
  runtime: "Runtime",
  schema: "Schema",
  ui: "UI",
  unlocode: "UN/LOCODE",
};

export const LAYER_LABELS: Record<string, string> = {
  access: "Access",
  ai: "AI",
  business: "Business",
  drizzle: "Drizzle",
  files: "Files",
  infrastructure: "Infrastructure",
  messaging: "Messaging",
  payments: "Payments",
  primitives: "Primitives",
  prisma: "Prisma",
  registries: "Registries",
  runtime: "Runtime",
  schema: "Schema",
  ui: "UI",
};

/** Docs sidebar section titles (one per docs folder / subpath area). */
export const FOLDER_LABELS: Record<string, string> = {
  abac: "ABAC",
  address: "Address",
  "api-key": "API keys",
  "business-calendar": "Business calendar",
  checksum: "Checksum",
  "command-palette": "Command palette",
  comms: "Comms",
  contact: "Contact",
  "currency-pair": "Currency pair",
  "data-grid": "Data grid",
  "design-system": "Design system",
  dimension: "Dimension",
  "doc-number": "Document numbers",
  "doc-shell": "Document shell",
  "doc-transitions": "Document transitions",
  "email-address": "Email address",
  "email-template": "Email templates",
  "entity-id": "Entity ID",
  epoch: "Epoch",
  store: "Document store",
  feedback: "Feedback",
  "file-manager": "File manager",
  "filter-builder": "Filter builder",
  "financial-ledger": "Financial ledger",
  "fiscal-calendar": "Fiscal calendar",
  "form-ui": "Form UI",
  fraction: "Fraction",
  geo: "Geo",
  "hash-chained-ledger": "Hash-chained ledger",
  health: "Health",
  idempotency: "Idempotency",
  "jwt-auth": "JWT auth",
  "kit-helpers": "Drizzle Kit helpers",
  "line-grid": "Line grid",
  "list-shell": "List shell",
  logger: "Logger",
  "master-detail": "Master-detail",
  modules: "Modules",
  money: "Money",
  multitab: "Multi-tab",
  oauth: "OAuth",
  opinion: "ERP routes",
  outbox: "Outbox",
  "payment-instrument": "Payment instrument",
  "payment-manager": "Payment manager",
  pbac: "PBAC",
  "pdf-render": "PDF render",
  percent: "Percent",
  person: "Person",
  phone: "Phone",
  "policy-ui": "Policy UI",
  qups: "QUPS",
  "rate-limit": "Rate limit",
  tenancy: "Tenancy",
  rbac: "RBAC",
  rest: "REST",
  "rounding-policy": "Rounding policy",
  "spreadsheet-operator": "Spreadsheet operator",
  "spreadsheet-render": "Spreadsheet render",
  "stock-movement": "Stock movement",
  tax: "Tax",
  timestamp: "Timestamp",
  uom: "Units of measure",
  valuations: "Valuations",
  "vercel-adapters": "Vercel adapters",
};

export function packageTitle(slug: string): string {
  return PACKAGE_TITLES[slug] ?? slug;
}

export function layerLabel(id: string): string {
  return LAYER_LABELS[id] ?? id;
}

/** `Start` and other non-folder section labels pass through unchanged. */
export function folderLabel(folderOrLabel: string): string {
  return FOLDER_LABELS[folderOrLabel] ?? folderOrLabel;
}
