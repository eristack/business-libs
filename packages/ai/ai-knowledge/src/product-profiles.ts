import type { Recipe, RecommendationMatch } from "./types.js";

export type RecommendProductProfile = "document-lines-erp";

/** Group package name surfaced in load plans when inventory/GL recipes are filtered. */
export const DOCUMENT_LINES_SUPPRESSED_PACKAGES = [
  "@eristack/business",
] as const;

/** Skills not loaded by default for document-with-lines products (group package `@eristack/business`). */
export const DOCUMENT_LINES_SUPPRESSED_SKILLS = [
  "stock-movement-core",
  "valuations-core",
  "financial-ledger-core",
] as const;

const EXPLICIT_INVENTORY_GL_TOKENS = [
  "inventory",
  "warehouse",
  "stock",
  "valuation",
  "fifo",
  "lifo",
  "general ledger",
  "gl posting",
  "financial ledger",
  "hash chain",
  "hash-chained",
] as const;

export function tokensExplicitlyRequestInventoryOrGl(
  tokens: string[],
): boolean {
  return tokens.some((token) =>
    EXPLICIT_INVENTORY_GL_TOKENS.some(
      (needle) => token.includes(needle) || needle.includes(token),
    ),
  );
}

export function recipeUsesSuppressedPackage(recipe: Recipe): boolean {
  return recipe.packages.some((pkg) =>
    pkg.skills.some((skill) =>
      (DOCUMENT_LINES_SUPPRESSED_SKILLS as readonly string[]).includes(skill),
    ),
  );
}

export function applyDocumentLinesProductProfile(
  matches: RecommendationMatch[],
  tokens: string[],
): RecommendationMatch[] {
  if (tokensExplicitlyRequestInventoryOrGl(tokens)) {
    return matches;
  }
  return matches.filter((match) => !recipeUsesSuppressedPackage(match.recipe));
}

export function documentLinesProductNote(): string {
  return (
    "Product profile document-lines-erp: suppressed default matches for inventory/GL skills on @eristack/business (" +
    DOCUMENT_LINES_SUPPRESSED_SKILLS.join(", ") +
    "). Mention inventory/GL explicitly to opt in."
  );
}