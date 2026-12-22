import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { runCli, type CliIo } from "../src/cli.js";
import { loadFixtureStandards } from "./helpers.js";
import { runDocumentHttpFlow, waitForHealth } from "./support/http-flow.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../../..");

function captureIo(cwd: string): CliIo & { stdoutText: string; stderrText: string } {
  const io = {
    cwd: () => cwd,
    interactive: () => false,
    stderrText: "",
    stdoutText: "",
    stderr(text: string) {
      io.stderrText += text;
    },
    stdout(text: string) {
      io.stdoutText += text;
    },
  };
  return io;
}

function run(cwd: string, command: string, args: string[], env: NodeJS.ProcessEnv) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed (${result.status})\n${result.stdout}\n${result.stderr}`,
    );
  }
  return result;
}

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("no port"));
        return;
      }
      const port = address.port;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

describe.skipIf(!process.env.ERISTACK_CLI_SMOKE)("generated app smoke", () => {
  const tempRoot = path.join(repoRoot, ".tmp-smoke", randomBytes(6).toString("hex"));
  let child: ChildProcess | undefined;

  afterAll(() => {
    child?.kill("SIGTERM");
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it(
    "installs, typechecks, tests, boots, logs in, and writes a numbered document",
    async () => {
      mkdirSync(tempRoot, { recursive: true });
      const { decisions } = loadFixtureStandards();
      const example = decisions.examples.find(
        (item) => item.id === "minimal-api-express-drizzle",
      );
      const answersPath = path.join(tempRoot, "answers.json");
      writeFileSync(answersPath, `${JSON.stringify(example!.answers, null, 2)}\n`);
      const appDir = path.join(tempRoot, "app");
      const io = captureIo(tempRoot);
      const code = await runCli(
        [
          "init",
          appDir,
          "--answers",
          answersPath,
          "--yes",
          "--json",
          "--no-install",
          "--no-git",
          "--link-workspace",
          repoRoot,
        ],
        io,
      );
      expect(code).toBe(0);

      const sqlitePath = path.join(appDir, "data", "smoke.sqlite");
      const env = {
        APP_DB_DIALECT: "sqlite",
        SQLITE_PATH: sqlitePath,
        JWT_ACCESS_SECRET: "smoke-access-secret-smoke-access-secret",
        TURBO_CACHE_DIR: path.join(tempRoot, "turbo-cache"),
      };

      // Generated app is its own pnpm workspace (pnpm-workspace.yaml). A plain
      // `pnpm install` here does not attach to the parent business-libs workspace.
      run(appDir, "pnpm", ["install"], env);
      run(
        path.join(appDir, "packages/db"),
        "pnpm",
        ["exec", "eristack-schema", "check"],
        env,
      );
      run(appDir, "pnpm", ["typecheck"], env);
      run(appDir, "pnpm", ["test"], env);

      const port = await freePort();
      child = spawn("pnpm", ["--filter", "@minimal-api/api", "start"], {
        cwd: appDir,
        env: { ...process.env, ...env, PORT: String(port) },
        stdio: "pipe",
      });
      const baseUrl = `http://127.0.0.1:${port}`;
      await waitForHealth(baseUrl);
      await runDocumentHttpFlow(baseUrl);
    },
    600_000,
  );
});
