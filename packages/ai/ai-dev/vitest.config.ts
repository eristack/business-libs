import { defineConfig } from "vitest/config";
import { eristackTest } from "../../../internal/vitest-config.mjs";

export default defineConfig({ test: eristackTest() });
