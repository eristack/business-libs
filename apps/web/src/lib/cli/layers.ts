// One colour per part of an app. Dots, code gutters and tiles all use it.
export const LAYER_COLORS: Record<string, string> = {
  base: "#8b8b96",
  "http-express": "#3b82f6",
  "http-nest": "#3b82f6",
  "orm-drizzle": "#06b6d4",
  "orm-prisma": "#06b6d4",
  "orm-drizzle-sibling": "#0891b2",
  "orm-prisma-sibling": "#0891b2",
  tenancy: "#a78bfa",
  "gateway-vercel": "#c084fc",
  "frontend-react": "#ec4899",
  qa: "#22c55e",
  "buildorder-backseat-first": "#f472b6",
  "module-documents": "#f59e0b",
  "module-accounting": "#eab308",
  "module-inventory": "#f97316",
  "module-payments": "#14b8a6",
  "module-messaging": "#6366f1",
  "module-files": "#84cc16",
  "oauth-client": "#a855f7",
  "magic-link": "#d946ef",
  "api-keys": "#8b5cf6",
  abac: "#ef4444",
  "deploy-vercel": "#94a3b8",
  "deploy-node": "#94a3b8",
};

/** The layer an option brings in, so the menu can show its colour and what it adds. */
export const OPTION_LAYERS: Record<string, string> = {
  "frontend=react": "frontend-react",
  "buildOrder=backseat-first": "buildorder-backseat-first",
  "qa=playwright": "qa",
  "http=express": "http-express",
  "http=nest": "http-nest",
  "orm=drizzle": "orm-drizzle",
  "orm=prisma": "orm-prisma",
  "tenancy=schema-per-tenant": "tenancy",
  "gateway=vercel": "gateway-vercel",
  "modules=accounting": "module-accounting",
  "modules=inventory": "module-inventory",
  "modules=payments": "module-payments",
  "modules=messaging": "module-messaging",
  "modules=files": "module-files",
  "signIn=oauth-client": "oauth-client",
  "signIn=magic-link": "magic-link",
  "signIn=api-keys": "api-keys",
  "authorization=rbac-abac": "abac",
  "deploy=vercel": "deploy-vercel",
  "deploy=node": "deploy-node",
};

export function layerColor(layer: string): string {
  return LAYER_COLORS[layer] ?? LAYER_COLORS.base!;
}
