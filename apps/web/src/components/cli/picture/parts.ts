import type { NodeId } from "@/lib/cli/flows";
import type { Picks } from "@/lib/cli/picks";

/** The CLI layers behind a part of the picture. The first one gives it its colour. */
export function layersOf(id: NodeId, picks: Picks): string[] {
  const other = picks.orm === "drizzle" ? "prisma" : "drizzle";
  const layers: Record<NodeId, string[]> = {
    accounting: ["module-accounting"],
    backseat: ["buildorder-backseat-first"],
    bank: ["module-payments"],
    client: picks.frontend === "react" ? ["frontend-react"] : ["base"],
    database: [`orm-${picks.orm}`, `orm-${other}-sibling`],
    documents: ["module-documents"],
    files: ["module-files"],
    gateway: ["gateway-vercel"],
    google: ["oauth-client"],
    guards: [`http-${picks.http}`],
    inbox: ["module-messaging", "magic-link"],
    inventory: ["module-inventory"],
    messaging: ["module-messaging"],
    operator: ["tenancy"],
    partner: ["api-keys"],
    payments: ["module-payments"],
    qa: ["qa"],
    roles: ["base", "abac"],
    signIn: ["base", "oauth-client", "magic-link", "api-keys"],
    storage: ["module-files"],
  };
  return layers[id];
}
