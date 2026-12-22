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
const snapshotDir = path.join(fixtureRoot, "qa/skeleton.spec.ts-snapshots");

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

type JsonAttachment = {
  name?: string;
  contentType?: string;
  path?: string;
  body?: string;
};

type JsonError = {
  message?: string;
};

type JsonResult = {
  status?: string;
  error?: JsonError;
  errors?: JsonError[];
  attachments?: JsonAttachment[];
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
};

type CrawlReport = {
  pages?: { url?: string; shape?: string; status?: number | null }[];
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

function firstResult(report: JsonReport, title: string): JsonResult | undefined {
  const spec = collectSpecs(report.suites).find((item) => item.title?.includes(title));
  return spec?.tests?.[0]?.results?.[0];
}

function resultText(result: JsonResult | undefined): string {
  const parts = [
    result?.error?.message ?? "",
    ...(result?.errors ?? []).map((error) => error.message ?? ""),
  ];
  return parts.join("\n");
}

function readCrawlReport(result: JsonResult | undefined): CrawlReport {
  const attachment = result?.attachments?.find((item) => item.name === "crawl.json");
  if (!attachment) {
    throw new Error("crawl.json attachment missing");
  }
  if (attachment.body) {
    const raw = attachment.body;
    const decoded = raw.trim().startsWith("{")
      ? raw
      : Buffer.from(raw, "base64").toString("utf8");
    return JSON.parse(decoded) as CrawlReport;
  }
  if (attachment.path && fs.existsSync(attachment.path)) {
    return JSON.parse(fs.readFileSync(attachment.path, "utf8")) as CrawlReport;
  }
  throw new Error("crawl.json attachment had no body or path");
}

function fixtureEnv(port: number, baseUrl: string): NodeJS.ProcessEnv {
  return {
    QA_BASE_URL: baseUrl,
    QA_FIXTURE_PORT: String(port),
    QA_USER: "",
    QA_PASSWORD: "",
    CI: "",
  };
}

describe.skipIf(!chromiumAvailable())("playwright crawl", () => {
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
    fs.rmSync(snapshotDir, { recursive: true, force: true });
  });

  it("visits one page per route shape and attaches crawl.json", () => {
    const run = runPlaywright(["qa/crawl-shapes.spec.ts"], fixtureEnv(port, baseUrl));
    expect(run.status).toBe(0);
    const result = firstResult(run.report, "one page per shape");
    const crawl = readCrawlReport(result);
    const urls = (crawl.pages ?? []).map((page) => page.url ?? "");
    const itemPages = urls.filter((url) => /\/items\/\d+$/.test(new URL(url).pathname));
    expect(itemPages).toHaveLength(1);
    expect(urls.some((url) => url.includes("/logout"))).toBe(false);
    expect(urls.some((url) => url.includes("/delete/"))).toBe(false);
    expect(urls.some((url) => url.includes("example.com"))).toBe(false);
    expect(result?.attachments?.some((item) => item.name === "crawl.json")).toBe(true);
  });

  it("honours maxPages", () => {
    const run = runPlaywright(["qa/crawl-max-pages.spec.ts"], fixtureEnv(port, baseUrl));
    expect(run.status).toBe(0);
    const crawl = readCrawlReport(firstResult(run.report, "maxPages"));
    expect(crawl.pages).toHaveLength(2);
  });

  it("never clicks buttons that would mutate server state", async () => {
    await fetch(`${baseUrl}/api/mutate-reset`, { method: "POST" });
    const run = runPlaywright(["qa/crawl-no-click.spec.ts"], fixtureEnv(port, baseUrl));
    expect(run.status).toBe(0);
    const state = (await (await fetch(`${baseUrl}/api/mutate-state`)).json()) as {
      mutations: number;
    };
    expect(state.mutations).toBe(0);
  });

  it("detects a lost session", () => {
    const run = runPlaywright(["qa/crawl-session.spec.ts"], fixtureEnv(port, baseUrl));
    expect(run.status).not.toBe(0);
    const message = resultText(firstResult(run.report, "lost session"));
    expect(message).toMatch(/session lost at /);
  });

  it("reports multiple soft failures", () => {
    const run = runPlaywright(["qa/crawl-soft.spec.ts"], fixtureEnv(port, baseUrl));
    expect(run.status).not.toBe(0);
    const message = resultText(firstResult(run.report, "soft failures"));
    expect(message).toMatch(/crawl boom A/);
    expect(message).toMatch(/crawl boom B/);
  });

  it("creates a skeleton snapshot, passes on rerun, and fails when structure changes", () => {
    fs.rmSync(snapshotDir, { recursive: true, force: true });
    const env = fixtureEnv(port, baseUrl);

    const created = runPlaywright(
      ["qa/skeleton.spec.ts", "--update-snapshots"],
      env,
    );
    expect(created.status).toBe(0);
    expect(fs.existsSync(snapshotDir)).toBe(true);
    const snapshots = fs.readdirSync(snapshotDir);
    expect(snapshots.some((name) => name.includes("variant") && name.endsWith(".txt"))).toBe(
      true,
    );
    expect(snapshots.every((name) => !name.includes(process.platform))).toBe(true);

    const rerun = runPlaywright(["qa/skeleton.spec.ts"], env);
    expect(rerun.status).toBe(0);

    const changed = runPlaywright(["qa/skeleton.spec.ts"], {
      ...env,
      QA_SKELETON_PAGE: "/variant-b.html",
    });
    expect(changed.status).not.toBe(0);
  });
});
