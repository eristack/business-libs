import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runCli, type CliIo } from "../src/cli.js";
import {
  mergeCapability,
  planAddOverlay,
  readBlueprintAnswers,
} from "../src/core/add.js";
import { compose } from "../src/core/compose.js";
import { CliError } from "../src/core/errors.js";
import { stripHashHeader } from "../src/core/hash.js";
import { resolveAnswers, resolveOrThrow } from "../src/core/resolve.js";
import type { FileTree } from "../src/core/types.js";
import { loadTemplateLayers as readTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards as readFixtureStandards, resolveExample } from "./helpers.js";

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

/** These tests build hundreds of apps: read each set of templates from disk once, frozen so no test can change it. */
function once<A extends unknown[], R>(read: (...args: A) => R): (...args: A) => R {
  const seen = new Map<string, R>();
  return (...args) => {
    const key = JSON.stringify(args);
    if (!seen.has(key)) seen.set(key, deepFreeze(read(...args)));
    return seen.get(key)!;
  };
}

const loadTemplateLayers = once(readTemplateLayers);
const loadFixtureStandards = once(readFixtureStandards);

function composeAnswers(answers: ReturnType<typeof resolveExample>): FileTree {
  const { decisions, standards } = loadFixtureStandards();
  const resolved = resolveOrThrow(answers, decisions, standards);
  return compose({
    blueprint: resolved.blueprint,
    layers: loadTemplateLayers(resolved.layers, resolved.answers),
  });
}

/** Lines per file, sorted: a later add inserts after the same marker, so only the order can differ. */
function sortedLines(tree: FileTree): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(tree)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([file, content]) => [file, stripHashHeader(content).body.split("\n").sort()]),
  );
}

function planCapability(
  current: FileTree,
  capability: string,
  expectedOld: FileTree = current,
) {
  const { decisions, standards } = loadFixtureStandards();
  const currentAnswers = readBlueprintAnswers(current, decisions);
  const merged = mergeCapability(currentAnswers, capability, decisions, undefined, {
    qaLayerExists: true,
  });
  const previous = resolveOrThrow(currentAnswers, decisions, standards);
  const resolved = resolveOrThrow(merged.answers, decisions, standards);
  const added = resolved.layers.filter((id) => !previous.layers.includes(id));
  return {
    merged,
    planned: planAddOverlay({
      currentFiles: current,
      expectedOld,
      installedLayers: loadTemplateLayers(previous.layers, resolved.answers),
      newLayers: loadTemplateLayers(added, resolved.answers, undefined, {
        requireBase: false,
      }),
      resolvedAnswers: resolved.answers,
      standards,
      warnings: resolved.warnings,
    }),
    resolved,
  };
}

const dirs: string[] = [];

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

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

describe("add plan", () => {
  const { decisions } = loadFixtureStandards();
  const minimal = resolveExample(decisions, "minimal-api-express-drizzle");

  it("overlays tenancy onto a minimal tree in memory", () => {
    const current = composeAnswers(minimal);
    const { planned } = planCapability(current, "tenancy");
    expect(planned.noop).toBe(false);
    expect(planned.addedLayers).toEqual(["tenancy"]);
    expect(planned.tree["apps/api/src/app.ts"]).toContain("tenancyMiddleware");
    expect(planned.tree["apps/api/src/boot.ts"]).toContain("bootTenancy");
    expect(planned.tree["eristack.json"]).toContain("schema-per-tenant");
    expect(planned.tree[".env.example"]).toContain("TENANCY_BASE_DOMAIN=");
    expect(planned.files).toContain("eristack.json");
    expect(planned.files.every((file) => planned.tree[file] !== undefined)).toBe(true);
  });

  it("overlays qa onto a React tree in memory", () => {
    const current = composeAnswers({ ...minimal, frontend: "react" });
    const { planned } = planCapability(current, "qa");
    expect(planned.noop).toBe(false);
    expect(planned.addedLayers).toEqual(["qa"]);
    expect(planned.tree["apps/web/playwright.config.ts"]).toContain("defineQaConfig");
    expect(planned.tree["apps/web/qa/crawl.spec.ts"]).toContain("crawl(page");
    expect(planned.tree["eristack.json"]).toContain('"qa": "playwright"');
    expect(planned.tree[".gitignore"]).toContain("qa/.auth/");
  });

  it("rejects add qa when the app is API-only", () => {
    const { standards } = loadFixtureStandards();
    const merged = mergeCapability(minimal, "qa", decisions, undefined, {
      qaLayerExists: true,
    });
    expect(() => resolveOrThrow(merged.answers, decisions, standards)).toThrow(CliError);
    try {
      resolveOrThrow(merged.answers, decisions, standards);
    } catch (error) {
      expect(error).toBeInstanceOf(CliError);
      expect((error as CliError).code).toBe("CONSTRAINT_VIOLATED");
      expect((error as CliError).reason).toBe(
        "QA preset requires a React frontend; API-only has no apps/web.",
      );
    }
  });

  it("overlays accounting onto a minimal tree in memory", () => {
    const current = composeAnswers(minimal);
    const { planned } = planCapability(current, "accounting");
    expect(planned.addedLayers).toEqual(["module-accounting"]);
    expect(planned.tree["apps/api/src/accounting-http.ts"]).toContain("createFinancialLedger");
    expect(planned.tree["packages/domain/src/accounting.ts"]).toContain("invoicePostingPairs");
    expect(planned.tree["eristack.json"]).toContain("accounting");
  });

  it.each([
    ["express", 97],
    ["nest", 27],
  ])("gives the same lines as choosing the capability at init (%s)", (http, pairs) => {
    const extras = [
      ["abac"],
      ["api-keys"],
      ["magic-link"],
      ["oauth-client"],
      ["accounting"],
      ["inventory"],
      ["payments"],
      ["messaging"],
      ["files"],
      ["qa"],
    ];
    const everything = [
      ["oauth-client", "magic-link", "api-keys", "abac", "qa"],
      ["accounting", "inventory", "payments", "messaging", "files", "abac", "qa"],
    ];
    const { standards } = loadFixtureStandards();
    const base = { ...minimal, frontend: "react" };
    let compared = 0;
    for (const installed of [[], ...extras, ...everything]) {
      for (const [capability] of [["tenancy"], ...extras]) {
        let answers = { ...base, http };
        for (const extra of installed) {
          answers = mergeCapability(answers, extra, decisions, undefined, {
            qaLayerExists: true,
          }).answers;
        }
        const merged = mergeCapability(answers, capability!, decisions, undefined, {
          qaLayerExists: true,
        });
        if (merged.alreadyPresent) continue;
        if (!resolveAnswers(answers, decisions, standards).ok) continue;
        if (!resolveAnswers(merged.answers, decisions, standards).ok) continue;
        // Tenancy replaces files; one other capability per installed set is enough.
        if (capability !== "tenancy" && installed.length !== 1) continue;
        const { planned } = planCapability(composeAnswers(answers), capability!);
        expect(sortedLines(planned.tree), `${http} [${installed.join()}] + ${capability}`).toEqual(
          sortedLines(composeAnswers(merged.answers)),
        );
        compared += 1;
      }
    }
    expect(compared).toBe(pairs);
  });

  it("keeps the routes and guards of installed layers when tenancy replaces app.ts", () => {
    const current = composeAnswers({
      ...minimal,
      authorization: "rbac-abac",
      frontend: "react",
      signIn: ["api-keys"],
    });
    const { planned } = planCapability(current, "tenancy");
    const app = planned.tree["apps/api/src/app.ts"]!;
    expect(app).toContain("tenancyMiddleware");
    expect(app).toContain("applyBrowserCors(app)");
    expect(app).toContain("authorizeDocumentPatch");
    expect(app).toContain("registerApiKeyRoutes");
  });

  it("is a no-op when the capability is already present", () => {
    const current = composeAnswers({ ...minimal, tenancy: "schema-per-tenant" });
    const merged = mergeCapability(
      readBlueprintAnswers(current, decisions),
      "tenancy",
      decisions,
    );
    expect(merged.alreadyPresent).toBe(true);
  });

  it("rejects foundation capabilities", () => {
    expect(() => mergeCapability(minimal, "nest", decisions)).toThrow(CliError);
    try {
      mergeCapability(minimal, "http", decisions);
    } catch (error) {
      expect(error).toBeInstanceOf(CliError);
      expect((error as CliError).code).toBe("ADD_NOT_ADDITIVE");
    }
  });

  it("refuses to replace an edited generated file", () => {
    const current = composeAnswers(minimal);
    const edited = {
      ...current,
      "apps/api/src/app.ts": `${current["apps/api/src/app.ts"] ?? ""}\n// hand edit\n`,
    };
    expect(() => planCapability(edited, "tenancy", current)).toThrow(CliError);
    try {
      planCapability(edited, "tenancy", current);
    } catch (error) {
      expect((error as CliError).code).toBe("ADD_CONFLICT");
      expect((error as CliError).reason).toContain("apps/api/src/app.ts");
    }
  });

  it("absorbs an AGENTS.md edit when the skills marker remains", () => {
    const current = composeAnswers(minimal);
    const agents = current["AGENTS.md"] ?? "";
    const stripped = stripHashHeader(agents);
    const editedBody = `${stripped.body.trimEnd()}\n\nHand note.\n`;
    const edited = {
      ...current,
      "AGENTS.md": `<!-- @eristack layer=base hash=sha256:${"0".repeat(64)} -->\n${editedBody}`,
    };
    const { planned } = planCapability(edited, "tenancy", current);
    expect(planned.tree["AGENTS.md"]).toContain("Hand note.");
    expect(planned.tree["AGENTS.md"]).toContain("@eristack/runtime#tenancy-core");
  });
});

describe("add cli", () => {
  it("dry-runs add tenancy on an init tree without writing", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eristack-add-"));
    dirs.push(dir);
    const { decisions } = loadFixtureStandards();
    const example = decisions.examples.find(
      (item) => item.id === "minimal-api-express-drizzle",
    );
    const answersPath = path.join(dir, "answers.json");
    writeFileSync(answersPath, `${JSON.stringify(example!.answers, null, 2)}\n`);
    const target = path.join(dir, "app");
    const initIo = captureIo(dir);
    const initCode = await runCli(
      [
        "init",
        target,
        "--answers",
        answersPath,
        "--yes",
        "--json",
        "--no-install",
        "--no-git",
      ],
      initIo,
    );
    expect(initCode).toBe(0);

    const dryIo = captureIo(dir);
    const dryCode = await runCli(
      ["add", "tenancy", "--cwd", target, "--dry-run", "--json", "--no-install"],
      dryIo,
    );
    expect(dryCode).toBe(0);
    const dry = JSON.parse(dryIo.stdoutText) as { files: string[]; dryRun: boolean };
    expect(dry.dryRun).toBe(true);
    expect(dry.files).toContain("apps/api/src/boot.ts");

    const addIo = captureIo(dir);
    const addCode = await runCli(
      ["add", "tenancy", "--cwd", target, "--json", "--no-install"],
      addIo,
    );
    expect(addCode).toBe(0);
    const added = JSON.parse(addIo.stdoutText) as { noop: boolean; layers: string[] };
    expect(added.noop).toBe(false);
    expect(added.layers).toContain("tenancy");

    const againIo = captureIo(dir);
    const againCode = await runCli(
      ["add", "tenancy", "--cwd", target, "--json", "--no-install"],
      againIo,
    );
    expect(againCode).toBe(0);
    const again = JSON.parse(againIo.stdoutText) as { noop: boolean; message: string };
    expect(again.noop).toBe(true);
    expect(again.message).toContain("already present");

    const nestIo = captureIo(dir);
    const nestCode = await runCli(
      ["add", "nest", "--cwd", target, "--json", "--no-install"],
      nestIo,
    );
    expect(nestCode).toBe(1);
    const nestErr = JSON.parse(nestIo.stdoutText) as { error: { code: string } };
    expect(nestErr.error.code).toBe("ADD_NOT_ADDITIVE");
  });
});
