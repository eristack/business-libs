#!/usr/bin/env node
/**
 * Decide how much CI has to prove, then write `mode`, `base` and `browser` to $GITHUB_OUTPUT.
 *
 *   mode=full      every package (pnpm check:all)
 *   mode=affected  packages changed since `base` (pnpm check, TURBO_SCM_BASE=base)
 *   browser=true   the @eristack/qa Playwright tests may run, so Chromium is installed
 *
 * Rules (fail safe: anything unclear means full):
 *   - schedule / workflow_dispatch / the `ci:full` label        → full
 *   - push: base is the previous tip of main (`before`); an unknown or all-zero `before`
 *     (first push, force push) → full
 *   - a changed path outside packages/, apps/, planning/ and .changeset/ (lockfile, tooling,
 *     workflows, root configs, turbo.json…) can change every package → full on push,
 *     and browser=true on a PR
 *   - pull_request: base is origin/main, exactly what `pnpm check` already did
 *
 * Env: GITHUB_EVENT_NAME, CI_BEFORE (push), CI_FULL_LABEL ("true"), GITHUB_OUTPUT.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const event = process.env.GITHUB_EVENT_NAME ?? "";
const before = process.env.CI_BEFORE ?? "";
const fullLabel = process.env.CI_FULL_LABEL === "true";
const SAFE = /^(packages|apps|planning|\.changeset)\//;
const QA = /^packages\/infrastructure\/qa\//;

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const commitExists = (sha) => {
  try {
    execFileSync("git", ["cat-file", "-e", `${sha}^{commit}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};
const changed = (range) => git("diff", "--name-only", range).split("\n").filter(Boolean);

let mode = "affected";
let base = "origin/main";
let browser = false;
let why = "";

if (event === "schedule" || event === "workflow_dispatch") {
  mode = "full";
  why = `${event} always checks everything`;
} else if (fullLabel) {
  mode = "full";
  why = "ci:full label";
} else if (event === "push") {
  if (!before || /^0+$/.test(before) || !commitExists(before)) {
    mode = "full";
    why = "no usable previous commit";
  } else {
    base = before;
    const files = changed(`${before}...HEAD`);
    const outside = files.filter((f) => !SAFE.test(f));
    if (outside.length > 0) {
      mode = "full";
      why = `shared files changed: ${outside.slice(0, 5).join(", ")}`;
    } else {
      why = `${files.length} files since ${before.slice(0, 7)}`;
    }
    browser = files.some((f) => QA.test(f));
  }
} else {
  const files = changed("origin/main...HEAD");
  browser = files.some((f) => QA.test(f) || !SAFE.test(f));
  why = `${files.length} files vs origin/main`;
}
if (mode === "full") browser = true;

console.log(`ci-scope: mode=${mode} base=${base} browser=${browser} (${why})`);
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `mode=${mode}\nbase=${base}\nbrowser=${browser}\n`);
}
