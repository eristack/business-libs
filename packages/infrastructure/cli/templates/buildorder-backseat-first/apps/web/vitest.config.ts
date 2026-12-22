import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: ["qa/**", "node_modules/**", "dist/**"],
    include: ["engine.test.ts", "src/**/*.test.ts"],
    passWithNoTests: true,
  },
});
