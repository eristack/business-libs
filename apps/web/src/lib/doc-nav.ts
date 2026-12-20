import type { DocMeta } from "@/lib/docs";

export function pageNavLabel(page: DocMeta, overviewLabel = "Overview") {
  return page.slug === "index" ? overviewLabel : page.title;
}
