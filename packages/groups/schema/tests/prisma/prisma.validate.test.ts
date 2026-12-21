import { describe, it } from "vitest";
import { canUsePrisma } from "@internal/test-harness";
import { generatePrismaFragment } from "../../src/db/prisma/index.js";
import {
  buildTableSetIr,
  prismaManifestAreas,
} from "../manifests/manifest-prisma-areas.js";
import { composeAndValidateFragment } from "./helpers.js";

const providers = ["postgresql", "sqlite"] as const;

describe("prisma validate", () => {
  const skip = !canUsePrisma();

  for (const area of prismaManifestAreas) {
    for (const provider of providers) {
      it.skipIf(skip)(`${area.package}/${area.area} ${provider}`, () => {
        const ir = buildTableSetIr(area);
        const fragment = generatePrismaFragment(ir, {
          provider,
          modelNames: area.modelNames,
        });
        const url =
          provider === "sqlite"
            ? "file:./validate-placeholder.sqlite"
            : "postgresql://localhost:5432/placeholder";
        composeAndValidateFragment(fragment, provider, url);
      });
    }
  }
});