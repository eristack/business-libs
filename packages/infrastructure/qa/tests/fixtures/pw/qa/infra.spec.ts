import { test } from "../../../../src/playwright/index.js";

test("infra error", async () => {
  throw new Error("net::ERR_CONNECTION_RESET");
});
