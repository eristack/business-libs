import type { OptionId } from "./picks.ts";

export type MenuGroup = {
  id: string;
  /** Something every app has, shown first and locked. */
  always?: "documents" | "password" | "roles";
  /** Pick exactly one. */
  choice: readonly OptionId[];
  /** Each one on or off. */
  switches: readonly OptionId[];
  /** The switches only make sense with this answer. */
  showSwitches?: OptionId;
};

/** The menu on the left. `scripts/check-cli-page.mjs` checks that every offered answer is in it. */
export const MENU: readonly MenuGroup[] = [
  {
    id: "web",
    choice: ["frontend=react", "frontend=api-only"],
    switches: ["buildOrder=backseat-first", "qa=playwright"],
    showSwitches: "frontend=react",
  },
  { id: "api", choice: ["http=express", "http=nest"], switches: [] },
  { id: "database", choice: ["orm=drizzle", "orm=prisma"], switches: ["sibling=other"] },
  {
    id: "companies",
    choice: ["tenancy=single", "tenancy=schema-per-tenant"],
    switches: ["gateway=vercel"],
  },
  {
    id: "modules",
    always: "documents",
    choice: [],
    switches: [
      "modules=accounting",
      "modules=inventory",
      "modules=payments",
      "modules=messaging",
      "modules=files",
    ],
  },
  {
    id: "signIn",
    always: "password",
    choice: [],
    switches: ["signIn=oauth-client", "signIn=magic-link", "signIn=api-keys"],
  },
  { id: "rules", always: "roles", choice: [], switches: ["authorization=rbac-abac"] },
  { id: "deploy", choice: ["deploy=vercel", "deploy=node"], switches: [] },
];

/** Turning one of these switches off means giving the other answer. */
export const OFF: Partial<Record<OptionId, OptionId>> = {
  "authorization=rbac-abac": "authorization=rbac",
  "buildOrder=backseat-first": "buildOrder=backend-first",
  "gateway=vercel": "gateway=none",
  "qa=playwright": "qa=none",
  "sibling=other": "sibling=none",
};

export const COSTING = [
  "fifo",
  "lifo",
  "fefo",
  "hifo",
  "lofo",
  "movingAverage",
  "weightedAverage",
  "standardCost",
] as const;
