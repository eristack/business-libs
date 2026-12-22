import { describe, expect, it } from "vitest";
import { createJwtAuth } from "../../src/jwt-auth/index.js";
import { listSessionsGrid, sessionDataGridSchema } from "../../src/jwt-auth/session-grid/index.js";
import { createMemoryRefreshTokenStore } from "../../src/jwt-auth/testing/index.js";

function createAuth() {
  return createJwtAuth({
    accessSecret: "test-access-secret-min-32-chars!!",
    accessTokenTtl: "15m",
    refreshTokenTtl: "7d",
    store: createMemoryRefreshTokenStore(),
    issuer: "eristack-test",
  });
}

describe("listSessionsGrid", () => {
  it("equals deprecated listSessions for the same query", async () => {
    const auth = createAuth();
    for (let i = 0; i < 3; i++) await auth.issueTokens({ subject: "user-1" });
    await auth.issueTokens({ subject: "user-2" });

    const query = {
      sorts: [{ field: "createdAt", dir: "asc" }],
      page: 1,
      pageSize: 2,
    } as const;
    const viaGrid = await listSessionsGrid(auth, "user-1", query);
    const viaLegacy = await auth.listSessions("user-1", query);
    expect(viaGrid).toEqual(viaLegacy);
    expect(viaGrid.items).toHaveLength(2);
    expect(await listSessionsGrid(auth, "user-1")).toEqual(
      await auth.listSessions("user-1"),
    );
  });

  it("re-exports the session schema", () => {
    expect(sessionDataGridSchema.fields.map((f) => f.name)).toContain("familyId");
  });
});
