export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type DecisionOption = {
  value: string;
  label: string;
  effect: string;
  offered: boolean;
};

export type ConstraintWhen = Record<string, string | boolean>;

export type ConstraintNeed = Record<string, string | boolean>;

export type RequiresRule = {
  when: ConstraintWhen;
  need?: ConstraintNeed;
  needFollowUp?: string;
  reason: string;
};

export type ConflictsRule = {
  when: ConstraintWhen;
  reason: string;
};

export type ProjectField = {
  id: string;
  kind: string;
  required?: boolean;
  default?: unknown;
  note?: string;
};

export type FollowUp = {
  id: string;
  parent?: string;
  when?: ConstraintWhen;
  question: string;
  multi?: boolean;
  options: DecisionOption[];
  default: unknown;
  requires?: RequiresRule[];
  conflicts?: ConflictsRule[];
  triggers?: string[];
};

export type Question = {
  id: string;
  question: string;
  multi?: boolean;
  options: DecisionOption[];
  default: unknown;
  requires: RequiresRule[];
  conflicts: ConflictsRule[];
  triggers: string[];
  followUps?: FollowUp[];
  fields?: ProjectField[];
};

export type DecisionExample = {
  id: string;
  title: string;
  answers: Record<string, unknown>;
  expect: {
    ok: boolean;
    layers?: string[];
    omitted?: string[];
    warnings?: string[];
    code?: string;
    reason?: string;
  };
};

export type DecisionsDoc = {
  kind: string;
  schemaVersion: string;
  status?: string;
  questions: Question[];
  followUps: FollowUp[];
  examples: DecisionExample[];
};

export type StandardEntry = {
  id: string;
  title: string;
  rule: string;
  packages: string[];
  skills: string[];
  enforcedBy: string;
  doctorCheck: string;
};

export type StandardsDoc = {
  version: string;
  kind: string;
  status?: string;
  ids: {
    appSupplied: string;
    libraryGenerated: string;
    note: string;
  };
  standards: StandardEntry[];
};

export type ProjectAnswers = {
  name: string;
  scope: string | null;
  extraLocales: string[];
  gitInit: boolean;
  install: boolean;
};

export type ResolvedAnswers = {
  archetype: string;
  http: string;
  orm: string;
  sibling: string;
  tenancy: string;
  gateway: string;
  frontend: string;
  buildOrder: string;
  modules: string[];
  signIn: string[];
  authorization: string;
  deploy: string;
  project: ProjectAnswers;
  costing?: string;
  oauthProviders?: string[];
  qa?: string;
};

export type LayerPatch = {
  file: string;
  marker: string;
  insert: string;
  when?: Record<string, string>;
};

export type LayerFile = {
  path: string;
  content: string;
};

export type Layer = {
  id: string;
  files: LayerFile[];
  patches: LayerPatch[];
  deps: Record<string, string>;
  scripts: Record<string, string>;
  env: string[];
};

export type FileTree = Record<string, string>;

export type BlueprintOrm = {
  primary: string;
  sibling: string | null;
};

export type BlueprintTenancy = {
  mode: string;
  gateway: string;
};

export type BlueprintAnswers = {
  archetype: string;
  http: string;
  orm: BlueprintOrm;
  tenancy: BlueprintTenancy;
  frontend: string;
  buildOrder: string;
  modules: string[];
  signIn: string[];
  authorization: string;
  deploy: string;
  project: ProjectAnswers;
  costing?: string;
  oauthProviders?: string[];
  qa?: string;
};

export type Blueprint = {
  kind: string;
  blueprint: string;
  standards: string;
  answers: BlueprintAnswers;
  installed: string[];
};

export type ResolveOk = {
  ok: true;
  answers: ResolvedAnswers;
  layers: string[];
  omitted: string[];
  packages: string[];
  standards: StandardEntry[];
  warnings: string[];
  blueprint: Blueprint;
};

export type ResolveFail = {
  ok: false;
  code: "ANSWERS_INVALID" | "CONSTRAINT_VIOLATED";
  reason: string;
};

export type ResolveResult = ResolveOk | ResolveFail;

export type PlanResult = ResolveOk & {
  files: string[];
};

export const BLUEPRINT_VERSION = "1";
export const NOT_OFFERED = "not offered in this CLI version";

export const LAYER_ORDER = [
  "base",
  "http-express",
  "http-nest",
  "orm-drizzle",
  "orm-prisma",
  "orm-drizzle-sibling",
  "orm-prisma-sibling",
  "tenancy",
  "gateway-vercel",
  "frontend-react",
  "qa",
  "buildorder-backseat-first",
  "module-documents",
  "module-accounting",
  "module-inventory",
  "module-payments",
  "module-messaging",
  "module-files",
  "oauth-client",
  "oauth-provider",
  "magic-link",
  "api-keys",
  "abac",
  "deploy-vercel",
  "deploy-node",
  "fixture-package",
] as const;
