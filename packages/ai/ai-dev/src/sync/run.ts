import { execSync } from "node:child_process";
import { formatExecError } from "../checks/runner.js";

export type SyncTarget = "docs" | "knowledge" | "deps" | "agent" | "all";

export function runSync(
  repoRoot: string,
  target: SyncTarget,
  check = false,
): { target: SyncTarget; check: boolean; ok: boolean; output: string } {
  const cmds: string[] = [];
  if (target === "deps" || target === "all") {
    cmds.push(
      check
        ? "node scripts/lockfile-check.mjs"
        : "node scripts/lockfile-sync.mjs",
    );
  }
  if (target === "docs" || target === "all" || target === "agent") {
    cmds.push(
      check
        ? "node scripts/docs-check.mjs"
        : "node scripts/docs-sync.mjs",
    );
  }
  if (target === "knowledge" || target === "all" || target === "agent") {
    cmds.push(
      check
        ? "pnpm --filter @eristack/ai-knowledge sync:check"
        : "pnpm --filter @eristack/ai-knowledge sync",
    );
  }
  if (target === "agent") {
    if (check) {
      cmds.push("node scripts/compact-agents-intent.mjs --check");
      cmds.push("node scripts/check-agents-intent-sync.mjs --ci");
    } else {
      cmds.push("pnpm agents:map");
    }
  }

  const outputs: string[] = [];
  try {
    for (const cmd of cmds) {
      outputs.push(
        execSync(cmd, { cwd: repoRoot, encoding: "utf8", stdio: "pipe" }),
      );
    }
    return { target, check, ok: true, output: outputs.join("\n").trim() };
  } catch (error) {
    return { target, check, ok: false, output: formatExecError(error) };
  }
}
