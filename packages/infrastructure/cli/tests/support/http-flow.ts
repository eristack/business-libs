export type HttpFlowResult = {
  documentId: string;
  documentNumber: string;
};

function fail(message: string): never {
  throw new Error(message);
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    fail(`Expected JSON from ${response.url}, got: ${text.slice(0, 200)}`);
  }
}

/**
 * Shared generated-app HTTP proof: health, register/login, two-currency
 * numbered document, Idempotency-Key replay, stale PATCH → 409.
 */
export async function runDocumentHttpFlow(baseUrl: string): Promise<HttpFlowResult> {
  const health = await fetch(`${baseUrl}/health`);
  if (health.status !== 200) {
    fail(`GET /health expected 200, got ${health.status}`);
  }

  const register = await fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      username: "smoke",
      password: "smoke-password",
      displayName: "Smoke",
    }),
  });
  if (register.status !== 201) {
    fail(`POST /auth/register expected 201, got ${register.status}`);
  }

  const login = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "smoke", password: "smoke-password" }),
  });
  if (login.status !== 200) {
    fail(`POST /auth/login expected 200, got ${login.status}`);
  }
  const tokens = (await readJson(login)) as { accessToken?: string };
  if (!tokens.accessToken) fail("POST /auth/login did not return accessToken");

  const payload = {
    currency: "USD",
    customerId: "cust-1",
    lines: [
      { currency: "USD", quantity: "2", unitPrice: "19.99" },
      { currency: "IDR", quantity: "1", unitPrice: "15000.50" },
    ],
  };
  const headers = {
    "content-type": "application/json",
    authorization: `Bearer ${tokens.accessToken}`,
    "Idempotency-Key": "smoke-doc-1",
  };
  const created = await fetch(`${baseUrl}/documents`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  if (created.status !== 200) {
    const body = await created.text();
    fail(`POST /documents expected 200, got ${created.status}: ${body.slice(0, 400)}`);
  }
  const document = (await readJson(created)) as {
    id: string;
    number: string;
    version: number;
    lines: Array<{ unitPrice: string; currency: string }>;
  };
  if (!/^DOC-/.test(document.number)) {
    fail(`Document number ${document.number} does not match /^DOC-/`);
  }
  if (document.lines.length !== 2) {
    fail(`Expected 2 document lines, got ${document.lines.length}`);
  }
  if (document.lines[0]?.unitPrice !== "19.99") {
    fail(`Expected unitPrice "19.99", got ${String(document.lines[0]?.unitPrice)}`);
  }
  if (typeof document.lines[0]?.unitPrice !== "string") {
    fail("unitPrice must stay a string");
  }
  if (document.lines[1]?.currency !== "IDR") {
    fail(`Expected second line currency IDR, got ${String(document.lines[1]?.currency)}`);
  }

  const replay = await fetch(`${baseUrl}/documents`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  if (replay.status !== 200) {
    fail(`Idempotent replay expected 200, got ${replay.status}`);
  }
  const replayed = (await readJson(replay)) as { id: string; number: string };
  if (replayed.id !== document.id) {
    fail(`Replay id ${replayed.id} !== ${document.id}`);
  }
  if (replayed.number !== document.number) {
    fail(`Replay number ${replayed.number} !== ${document.number}`);
  }

  const stale = await fetch(`${baseUrl}/documents/${document.id}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${tokens.accessToken}`,
    },
    body: JSON.stringify({ expectedVersion: 0, status: "draft" }),
  });
  if (stale.status !== 409) {
    fail(`Stale PATCH expected 409, got ${stale.status}`);
  }
  const staleBody = (await readJson(stale)) as { error?: { code?: string } };
  if (staleBody.error?.code !== "CONFLICT_VERSION") {
    fail(`Stale PATCH expected CONFLICT_VERSION, got ${String(staleBody.error?.code)}`);
  }

  return { documentId: document.id, documentNumber: document.number };
}

export async function waitForHealth(baseUrl: string, timeoutMs = 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {
      // still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  fail(`API at ${baseUrl} did not become healthy`);
}
