import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { generatePrismaFragment } from "../../src/db/prisma/index.js";
import {
  buildTableSetIr,
  prismaManifestAreas,
} from "../manifests/manifest-prisma-areas.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixturesRoot = join(here, "../fixtures/prisma");
const UPDATE = process.env.UPDATE_FIXTURES === "1";

const providers = ["postgresql", "sqlite"] as const;

describe("prisma fragment golden fixtures", () => {
  for (const area of prismaManifestAreas) {
    for (const provider of providers) {
      it(`${area.package}/${area.area} ${provider}`, () => {
        const ir = buildTableSetIr(area);
        const text = generatePrismaFragment(ir, {
          provider,
          modelNames: area.modelNames,
        });
        const rel = join(area.package, `${area.area}.${provider}.prisma`);
        const fixturePath = join(fixturesRoot, rel);
        if (UPDATE) {
          mkdirSync(dirname(fixturePath), { recursive: true });
          writeFileSync(fixturePath, text, "utf8");
        }
        const expected = readFileSync(fixturePath, "utf8");
        expect(text).toBe(expected);
      });
    }
  }
});