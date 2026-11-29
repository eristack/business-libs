import { defineConfig } from "vitest/config";
import { eristackTest } from "../../../internal/vitest-config.mjs";

export default defineConfig({ test: eristackTest({
  // Gunzip + ~92k row parse/build exceeds default 5s on CI runners.
  testTimeout: 30_000,
  hookTimeout: 30_000,
}) });
