import { defineConfig } from "vitest/config";
import { eristackTest } from "../../../tooling/config/vitest.mjs";

// Browser-backed tests spawn `playwright test` against a fixture site: give them room.
export default defineConfig({
  test: eristackTest({ include: ["tests/**/*.test.ts"], testTimeout: 120_000 }),
});
