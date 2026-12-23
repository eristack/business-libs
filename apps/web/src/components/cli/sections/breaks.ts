/** Small edits that break one doctor rule. Looked up in the generated files. */

export const DOCTOR_BREAKS = [
  { check: "float-money", id: "float-money" },
  { check: "patch-expected-version", id: "patch-expected-version" },
  { check: "post-idempotency", id: "post-idempotency" },
  { check: "memory-store-imports", id: "memory-store-imports" },
  { check: "error-envelope-409", id: "error-envelope-409" },
  { check: "create-memory-production", id: "create-memory-production" },
] as const;

export type DoctorBreakId = (typeof DOCTOR_BREAKS)[number]["id"];

export type AppliedBreak = {
  file: string;
  files: Record<string, string>;
  id: DoctorBreakId;
  line: number;
};

const FLOAT_FROM = "const unitPrice = Money.of(input.unitPrice, input.currency);";
const FLOAT_TO = "const unitPrice = Number(input.unitPrice);";
const MEMORY_IMPORT =
  'import { createMemoryCredentialStore } from "@eristack/access/jwt-auth/testing";\n';
const RAW_409 =
  '\nexport function rawConflict(): { status: 409; message: string } {\n  return { status: 409, message: "conflict" };\n}\n';
const MEMORY_CALL = "\nvoid createMemoryCredentialStore();\n";

function findFile(
  files: Record<string, string>,
  pred: (path: string, text: string) => boolean,
): string | undefined {
  return Object.keys(files)
    .sort()
    .find((path) => pred(path, files[path]!));
}

function afterHeader(text: string, insert: string): string {
  const nl = text.indexOf("\n");
  if (nl < 0) return insert + text;
  return `${text.slice(0, nl + 1)}${insert}${text.slice(nl + 1)}`;
}

function firstChangedLine(before: string, after: string): number {
  const left = before.split("\n");
  const right = after.split("\n");
  const max = Math.max(left.length, right.length);
  for (let index = 0; index < max; index += 1) {
    if (left[index] !== right[index]) return index + 1;
  }
  return 1;
}

function edit(
  files: Record<string, string>,
  id: DoctorBreakId,
  file: string,
  nextText: string,
): AppliedBreak {
  return {
    file,
    files: { ...files, [file]: nextText },
    id,
    line: firstChangedLine(files[file]!, nextText),
  };
}

function patchFile(files: Record<string, string>): string | undefined {
  return findFile(files, (_path, text) =>
    /(?:app\.patch\(\s*["'`]\/documents|@Patch\(\s*["'`]documents)/.test(text),
  );
}

function postFile(files: Record<string, string>): string | undefined {
  return findFile(files, (_path, text) =>
    /(?:app\.post\(\s*["'`]\/documents["'`]|@Post\(\s*["'`]documents["'`])/.test(text),
  );
}

function credentialFile(files: Record<string, string>): string | undefined {
  return findFile(
    files,
    (path, text) =>
      path.startsWith("apps/api/") && /create(?:Drizzle|Prisma)CredentialStore/.test(text),
  );
}

function envelopeFile(files: Record<string, string>): string | undefined {
  return findFile(
    files,
    (path, text) =>
      path.startsWith("apps/api/") && /(?:status\(\s*409\s*\)|status:\s*409)/.test(text),
  );
}

/** Apply one break. Null when the generated app does not contain the line to change. */
export function applyBreak(
  files: Record<string, string>,
  id: DoctorBreakId,
): AppliedBreak | null {
  if (id === "float-money") {
    const file = "packages/domain/src/documents.ts";
    const text = files[file];
    if (!text?.includes(FLOAT_FROM)) return null;
    return edit(files, id, file, text.replace(FLOAT_FROM, FLOAT_TO));
  }

  if (id === "patch-expected-version") {
    const file = patchFile(files);
    if (!file || !files[file]!.includes("expectedVersion")) return null;
    return edit(files, id, file, files[file]!.replaceAll("expectedVersion", "version"));
  }

  if (id === "post-idempotency") {
    const file = postFile(files);
    if (!file) return null;
    const before = files[file]!;
    const text = before
      .replaceAll("wrapIdempotentHandler", "passthroughHandler")
      .replaceAll("AppIdempotencyInterceptor", "AppInterceptor")
      .replaceAll("Idempotency-Key", "Request-Key")
      .replaceAll("idempotency-key", "request-key")
      .replaceAll("idempotencyGuard", "requestGuard");
    if (text === before) return null;
    return edit(files, id, file, text);
  }

  if (id === "memory-store-imports") {
    const file = credentialFile(files);
    if (!file) return null;
    return edit(files, id, file, afterHeader(files[file]!, MEMORY_IMPORT));
  }

  if (id === "error-envelope-409") {
    const file = envelopeFile(files);
    if (!file) return null;
    return edit(files, id, file, `${files[file]!}${RAW_409}`);
  }

  const file = credentialFile(files);
  if (!file) return null;
  return edit(files, id, file, `${files[file]!}${MEMORY_CALL}`);
}

/** Apply every active break, in list order, on a copy of the generated files. */
export function applyBreaks(
  files: Record<string, string>,
  ids: readonly DoctorBreakId[],
): { applied: AppliedBreak[]; files: Record<string, string> } {
  const applied: AppliedBreak[] = [];
  let next = files;
  for (const id of ids) {
    const result = applyBreak(next, id);
    if (!result) continue;
    applied.push(result);
    next = result.files;
  }
  return { applied, files: next };
}
