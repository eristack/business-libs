import type { FileTree } from "@eristack/cli";

/** The Prisma fragment that maps this table, if the CLI wrote one. */
export function prismaFileFor(
  table: string,
  files: FileTree,
): { file: string; line: number } | null {
  const needle = `@@map("${table}")`;
  const matches = Object.keys(files)
    .filter((file) => file.endsWith(".prisma") && files[file]!.includes(needle))
    .sort((a, b) => Number(b.includes("postgresql")) - Number(a.includes("postgresql")));
  const file = matches[0];
  if (!file) return null;
  const text = files[file]!;
  return { file, line: text.slice(0, text.indexOf(needle)).split("\n").length };
}
