import nodeModule from "node:module";

const TYPE_MARKER = ".$type<";

/** Strip `.$type<…>()` to `.$type()` using balanced angle brackets (nested generics safe). */
function stripDollarTypeGenerics(code: string): string {
  let out = "";
  let i = 0;
  while (i < code.length) {
    const at = code.indexOf(TYPE_MARKER, i);
    if (at === -1) {
      out += code.slice(i);
      break;
    }
    out += code.slice(i, at);
    let j = at + TYPE_MARKER.length;
    let depth = 1;
    while (j < code.length) {
      const ch = code[j]!;
      if (ch === "<") depth++;
      else if (ch === ">") {
        depth--;
        if (depth === 0) {
          j++;
          break;
        }
      }
      j++;
    }
    out += ".$type()";
    if (code.slice(j, j + 2) === "()") {
      j += 2;
    }
    i = j;
  }
  return out;
}

/** Prepare generated Drizzle TS for Node dynamic import in parity checks. */
export function toParityEsm(code: string): string {
  const strip = (nodeModule as { stripTypeScriptTypes?: (code: string) => string }).stripTypeScriptTypes;
  if (typeof strip === "function") {
    // Real TypeScript erasure: handles `type` imports, return annotations and typed parameters.
    return strip(stripDollarTypeGenerics(code)).replace(/\.\$type\s+\(\)/g, ".$type()");
  }
  return stripDollarTypeGenerics(code).replace(/^export type .+;\s*$/gm, "");
}