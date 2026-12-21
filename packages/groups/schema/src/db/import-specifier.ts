import path from "node:path";

/** True when the string is a filesystem path to resolve, not an npm/node import specifier. */
export function isPathModuleSpecifier(module: string): boolean {
  return path.isAbsolute(module) || module.startsWith("./") || module.startsWith("../");
}

/** Resolve config-relative paths; leave package specifiers (@scope/pkg, bare names) verbatim. */
export function resolveConfigModulePath(configDir: string, modulePath: string): string {
  if (!isPathModuleSpecifier(modulePath)) return modulePath;
  if (path.isAbsolute(modulePath)) return modulePath;
  return path.resolve(configDir, modulePath);
}

/** Import path to emit in generated Drizzle modules. */
export function drizzleEmitImportModule(outFile: string, module: string): string {
  if (!isPathModuleSpecifier(module)) return module;
  let rel = path.relative(path.dirname(outFile), module);
  if (!rel.startsWith(".")) rel = `./${rel}`;
  return rel;
}