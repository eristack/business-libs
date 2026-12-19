import { describe, expect, it } from "vitest";
import { createJwtAuth } from "../../src/jwt-auth/core/create-jwt-auth.js";
import { createBackseatJwtAuthStores } from "../../src/jwt-auth/backseat/index.js";

describe("backseat jwt-auth stores", () => {
  it("loads backseat from src (dist export map checked by pnpm check)", async () => {
    const mod = await import("../../src/jwt-auth/backseat/index.js");
    expect(mod.registerJwtAuthBackseat).toBeTypeOf("function");
    expect(mod.createBackseatJwtAuthStores).toBeTypeOf("function");
  });

  it("persists credentials and refresh tokens", async () => {
    const { credentials, refreshTokens } = createBackseatJwtAuthStores();
    const auth = createJwtAuth({
      credentials,
      store: refreshTokens,
      accessSecret: "test-access-secret-min-32-chars!!",
      refreshSecret: "test-refresh-secret-min-32-chars!",
    });

    await auth.registerCredentials({
      subject: "u1",
      username: "alice",
      password: "secret123",
    });

    const pair = await auth.login({ username: "alice", password: "secret123" });
    expect(pair.accessToken).toBeTruthy();

    const cred = await credentials.findByUsername("alice");
    expect(cred?.subject).toBe("u1");
  });
});
