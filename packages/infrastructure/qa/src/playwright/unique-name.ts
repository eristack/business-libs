import { randomBytes } from "node:crypto";

const runId = randomBytes(2).toString("hex");
let counter = 0;

/** `${prefix} qa-${runId}-${n}` — unique per worker process. */
export function uniqueName(prefix: string): string {
  counter += 1;
  return `${prefix} qa-${runId}-${counter}`;
}
