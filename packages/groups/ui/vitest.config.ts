import { defineConfig } from "vitest/config";
import { eristackTest } from "../../../tooling/config/vitest.mjs";

export default defineConfig({
  test: eristackTest({ include: ["tests/**/*.test.{ts,tsx}"] }),
});