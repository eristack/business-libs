import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineQaConfig } from "../../../src/playwright/index.js";

const port = process.env.QA_FIXTURE_PORT || "4177";
const devUrl = `http://127.0.0.1:${port}`;
const serve = path.join(path.dirname(fileURLToPath(import.meta.url)), "../serve.mjs");

export default defineQaConfig(
  {
    devUrl,
    devServer:
      process.env.QA_FIXTURE_DEV_SERVER ||
      `PORT=${port} node ${JSON.stringify(serve)}`,
  },
  {
    testDir: "qa",
    reporter: [["json"]],
  },
);
