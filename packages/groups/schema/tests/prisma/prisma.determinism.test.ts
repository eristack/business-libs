import { describe, expect, it } from "vitest";
import { generatePrismaFragment } from "../../src/db/prisma/index.js";
import {
  buildTableSetIr,
  prismaManifestAreas,
} from "../manifests/manifest-prisma-areas.js";

describe("prisma fragment determinism", () => {
  it("same IR and options yield identical text", () => {
    const area = prismaManifestAreas[0]!;
    const ir = buildTableSetIr(area);
    const opts = { provider: "postgresql" as const, modelNames: area.modelNames };
    const a = generatePrismaFragment(ir, opts);
    const b = generatePrismaFragment(ir, opts);
    expect(a).toBe(b);
  });
});