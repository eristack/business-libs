import { defineQaConfig } from "@eristack/qa/playwright";

export default defineQaConfig({
  devServer: "pnpm run dev",
  devUrl: "http://127.0.0.1:4173",
});
