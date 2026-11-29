import { defineConfig } from "vitest/config";
import { eristackTest } from "../../../internal/vitest-config.mjs";

export default defineConfig({
  test: eristackTest({
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "tests/**/*.test.ts"],
    // scrypt (N=16384) exceeds 5s when turbo runs the whole repo at once.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  }),
});
