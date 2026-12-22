import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: ["qa/**", "node_modules/**", "dist/**"],
    passWithNoTests: true,
  },
});
