export type CatalogSkill = {
  id: string;
  name: string;
  packageName: string;
  description: string;
  type: string;
  loadCommand: string;
};

export type CatalogPackage = {
  name: string;
  version: string;
  description: string;
  slug: string;
  adapters: string[];
  skills: CatalogSkill[];
};

export type KnowledgeCatalog = {
  /** SHA-256 prefix of `packages`. Not a timestamp. */
  generatedAt: string;
  packages: CatalogPackage[];
};

export type RecipePackageRef = {
  name: string;
  skills: string[];
  role: "primary" | "supporting";
};

export type Recipe = {
  id: string;
  title: string;
  priority: number;
  triggers: string[];
  rationale: string;
  /** Machine-readable canonical skills (e.g. @eristack/ai-knowledge#document-lines-erp). */
  canonicalSkills?: string[];
  packages: RecipePackageRef[];
};

export type RecommendationMatch = {
  recipe: Recipe;
  score: number;
  matchedTriggers: string[];
};

export type RecommendOptions = {
  /** Narrows default package matches (e.g. document-lines ERP suppresses stock/GL). */
  product?: "document-lines-erp";
};

export type RecommendationResult = {
  input: string[];
  matches: RecommendationMatch[];
  unmatched: string[];
  fallbackNote: string | null;
  /** Set when `product` profile filtered inventory/GL recipes. */
  productNote?: string | null;
};

export type LoadPlanStep = {
  packageName: string;
  skillId: string;
  loadCommand: string;
  recipeIds: string[];
  reason: string;
};

export type LoadPlan = {
  input: string[];
  steps: LoadPlanStep[];
  unmatched: string[];
  productNote?: string | null;
  suppressedPackages?: string[];
};
