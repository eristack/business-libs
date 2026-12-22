import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(here, "../..");
const fixtureRoot = path.join(pkgRoot, "tests/fixtures/pw");
const serveScript = path.join(pkgRoot, "tests/fixtures/serve.mjs");

function chromiumAvailable(): boolean {
  try {
    return fs.existsSync(chromium.executablePath());
  } catch {
    return false;
  }
}

async function freePort(): Promise<number> {
  return await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("no port"));
        return;
      }
      const port = address.port;
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
    server.on("error", reject);
  });
}

type JsonResult = {
  status?: string;
  retry?: number;
  error?: { message?: string };
};

type JsonTest = {
  results?: JsonResult[];
  status?: string;
};

type JsonSpec = {
  title?: string;
  tests?: JsonTest[];
};

type JsonSuite = {
  specs?: JsonSpec[];
  suites?: JsonSuite[];
};

type JsonReport = {
  suites?: JsonSuite[];
  stats?: { unexpected?: number; expected?: number };
};

function collectSpecs(suites: JsonSuite[] | undefined, out: JsonSpec[] = []): JsonSpec[] {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) out.push(spec);
    collectSpecs(suite.suites, out);
  }
  return out;
}

function parseReport(stdout: string): JsonReport {
  const start = stdout.indexOf("{");
  const end = stdout.lastIndexOf("}");
  if (start < 0 || end < start) {
    throw new Error(`playwright json missing:\n${stdout}`);
  }
  return JSON.parse(stdout.slice(start, end + 1)) as JsonReport;
}

function runPlaywright(
  args: string[],
  env: NodeJS.ProcessEnv,
): { status: number | null; report: JsonReport; stdout: string; stderr: string } {
  const playwrightBin = path.join(pkgRoot, "node_modules/.bin/playwright");
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), "qa-pw-"));
  const result = spawnSync(
    playwrightBin,
    [
      "test",
      "--config",
      "playwright.config.ts",
      "--reporter=json",
      "--output",
      outputDir,
      ...args,
    ],
    {
      cwd: fixtureRoot,
      env: { ...process.env, ...env },
      encoding: "utf8",
      timeout: 90_000,
    },
  );
  const stdout = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  const report = parseReport(result.stdout || stdout);
  fs.rmSync(outputDir, { recursive: true, force: true });
  return {
    status: result.status,
    report,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

describe.skipIf(!chromiumAvailable())("playwright preset", () => {
  let port = 0;
  let server: ChildProcess | undefined;
  let baseUrl = "";

  beforeAll(async () => {
    port = await freePort();
    baseUrl = `http://127.0.0.1:${port}`;
    server = spawn(process.execPath, [serveScript], {
      cwd: pkgRoot,
      env: { ...process.env, PORT: String(port) },
      stdio: "pipe",
    });
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("fixture server timeout")), 10_000);
      server?.stdout?.on("data", (chunk: Buffer) => {
        if (chunk.toString().includes("listening")) {
          clearTimeout(timer);
          resolve();
        }
      });
      server?.on("error", reject);
    });
  });

  afterAll(() => {
    server?.kill("SIGTERM");
  });

  it("fails a guard error once even when retries are configured", () => {
    const run = runPlaywright(["qa/guard-console.spec.ts"], {
      CI: "1",
      QA_BASE_URL: baseUrl,
      QA_FIXTURE_PORT: String(port),
      QA_USER: "",
      QA_PASSWORD: "",
    });
    expect(run.status).not.toBe(0);
    const spec = collectSpecs(run.report.suites).find((item) =>
      item.title?.includes("console error"),
    );
    expect(spec?.tests?.[0]?.results?.length).toBe(1);
    const message = spec?.tests?.[0]?.results?.[0]?.error?.message ?? "";
    expect(message).toMatch(/QA guard/);
    expect(message).not.toMatch(
      /Target crashed|worker process exited unexpectedly|net::ERR_|ECONNRESET|socket hang up/,
    );
  });

  it("retries an infrastructure error", () => {
    const run = runPlaywright(["qa/infra.spec.ts"], {
      CI: "1",
      QA_BASE_URL: baseUrl,
      QA_FIXTURE_PORT: String(port),
      QA_USER: "",
    });
    expect(run.status).not.toBe(0);
    const spec = collectSpecs(run.report.suites).find((item) =>
      item.title?.includes("infra error"),
    );
    expect(spec?.tests?.[0]?.results?.length).toBe(3);
  });

  it("logs in once and reuses storageState", () => {
    const auth = path.join(fixtureRoot, "qa/.auth/user.json");
    fs.rmSync(path.dirname(auth), { recursive: true, force: true });
    const run = runPlaywright(["qa/login.spec.ts"], {
      QA_BASE_URL: baseUrl,
      QA_FIXTURE_PORT: String(port),
      QA_USER: "qa@example.test",
      QA_PASSWORD: "secret",
      CI: "",
    });
    expect(run.stderr + run.stdout).toBeTruthy();
    expect(run.status).toBe(0);
    expect(fs.existsSync(auth)).toBe(true);
    const spec = collectSpecs(run.report.suites).find((item) =>
      item.title?.includes("storageState"),
    );
    expect(spec?.tests?.[0]?.status).toBe("expected");
  });

  it("starts webServer when QA_BASE_URL is unset", async () => {
    const localPort = await freePort();
    const run = runPlaywright(["qa/clean.spec.ts"], {
      QA_BASE_URL: "",
      QA_FIXTURE_PORT: String(localPort),
      QA_USER: "",
      CI: "",
    });
    expect(run.status).toBe(0);
  });

  it("skips webServer when QA_BASE_URL is set", () => {
    const marker = path.join(fixtureRoot, "webserver-started.txt");
    fs.rmSync(marker, { force: true });
    const run = runPlaywright(["qa/clean.spec.ts"], {
      QA_BASE_URL: baseUrl,
      QA_FIXTURE_PORT: String(port),
      QA_USER: "",
      CI: "1",
      QA_FIXTURE_DEV_SERVER: `node -e "require('fs').writeFileSync(${JSON.stringify(marker)}, 'started'); process.exit(1)"`,
    });
    expect(fs.existsSync(marker)).toBe(false);
    expect(run.status).toBe(0);
  });

  it("ignores 4xx Failed to load resource noise", () => {
    const run = runPlaywright(["qa/guard-404.spec.ts"], {
      QA_BASE_URL: baseUrl,
      QA_FIXTURE_PORT: String(port),
      QA_USER: "",
    });
    expect(run.status).toBe(0);
  });
});
