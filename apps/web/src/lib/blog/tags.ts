const TAG_LABELS: Record<string, string> = {
  ai: "AI",
  ui: "UI",
  ux: "UX",
  api: "API",
  sql: "SQL",
  erp: "ERP",
  pdf: "PDF",
  jwt: "JWT",
  oauth: "OAuth",
  rbac: "RBAC",
  abac: "ABAC",
  pbac: "PBAC",
  csv: "CSV",
  json: "JSON",
  html: "HTML",
  css: "CSS",
  id: "ID",
  iso: "ISO",
  http: "HTTP",
  rest: "REST",
  orm: "ORM",
  ci: "CI",
  cd: "CD",
  llm: "LLM",
  mcp: "MCP",
  npm: "npm",
  typescript: "TypeScript",
  javascript: "JavaScript",
  postgres: "Postgres",
  nextjs: "Next.js",
  drizzle: "Drizzle",
  indonesia: "Indonesia",
};

export function normalizeTag(raw: string): string {
  let tag = raw.trim().toLowerCase().replace(/[\s_]+/g, "-");
  tag = tag.replace(/[^a-z0-9-]/g, "");
  tag = tag.replace(/-+/g, "-").replace(/^-+|-+$/g, "");
  if (tag.length > 32) tag = tag.slice(0, 32).replace(/-+$/g, "");
  return tag;
}

export function parseTags(input: string | string[]): string[] {
  const rawParts: string[] = [];
  if (typeof input === "string") {
    for (const part of input.split(",")) rawParts.push(part);
  } else {
    for (const item of input) {
      if (typeof item === "string") rawParts.push(item);
    }
  }

  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of rawParts) {
    const normalized = normalizeTag(part);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
    if (out.length >= 8) break;
  }
  return out;
}

export function tagLabel(tag: string): string {
  const key = normalizeTag(tag);
  if (!key) return "";
  const mapped = TAG_LABELS[key];
  if (mapped) return mapped;
  const spaced = key.replace(/-/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}