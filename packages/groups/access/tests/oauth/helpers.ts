import express from "express";
import { createOAuthConsumer } from "../../src/oauth/core/create-oauth-consumer.js";
import { createMemoryOAuthIdpDriver } from "../../src/oauth/client/memory-idp-driver.js";
import { createMemoryOAuthPendingStore } from "../../src/oauth/testing/index.js";
import { createOAuthConsumerRouter } from "../../src/oauth/express/index.js";

const REDIRECT = "https://app.test/oauth/callback";

export function createTestOAuthConsumerApp() {
  const consumer = createOAuthConsumer({
    drivers: { memory: createMemoryOAuthIdpDriver("memory") },
    pendingStore: createMemoryOAuthPendingStore(),
    allowedRedirectUris: [REDIRECT],
  });

  const app = express();
  app.use("/oauth", createOAuthConsumerRouter({ consumer }));
  return { app, consumer, redirectUri: REDIRECT };
}
