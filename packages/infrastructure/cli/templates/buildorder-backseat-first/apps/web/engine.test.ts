import { describe, expect, it } from "vitest";
import { createBackseatRuntime } from "./src/backseat/engine.js";

describe("backseat document spine", () => {
  it("logs in, allocates a DOC- number, and keeps two-currency lines", async () => {
    const { api } = await createBackseatRuntime("memory");
    const login = await api.fetch("/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "smoke", password: "smoke-password" }),
    });
    expect(login.status).toBe(200);
    const tokens = (await login.json()) as { accessToken?: string };
    expect(tokens.accessToken).toBeTruthy();

    const created = await api.fetch("/documents", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${tokens.accessToken}`,
        "idempotency-key": "test-doc-1",
      },
      body: JSON.stringify({
        currency: "USD",
        customerId: "walk-in",
        lines: [
          { currency: "USD", quantity: "2", unitPrice: "19.99" },
          { currency: "IDR", quantity: "1", unitPrice: "15000.50" },
        ],
      }),
    });
    expect(created.status).toBe(200);
    const document = (await created.json()) as {
      number: string;
      lines: Array<{ currency: string; unitPrice: string }>;
    };
    expect(document.number).toMatch(/^DOC-/);
    expect(document.lines).toHaveLength(2);
    expect(document.lines[0]?.unitPrice).toBe("19.99");
    expect(document.lines[1]?.currency).toBe("IDR");
  });
});
