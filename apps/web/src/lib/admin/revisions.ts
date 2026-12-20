import type { SqlRunner } from "./db";

export type RevisionRow = {
  id: string;
  post_id: string;
  title: string;
  description: string;
  body_md: string;
  saved_at: Date;
};

const KEEP = 30;
const AUTOSAVE_GAP_MS = 5 * 60_000;

function rowToRevision(row: Record<string, unknown>): RevisionRow {
  return {
    id: String(row.id),
    post_id: String(row.post_id),
    title: String(row.title),
    description: String(row.description),
    body_md: String(row.body_md),
    saved_at: new Date(String(row.saved_at)),
  };
}

export function revisionDiffLines(a: string, b: string): number {
  const la = a.split("\n");
  const lb = b.split("\n");
  let d = Math.abs(la.length - lb.length);
  const n = Math.min(la.length, lb.length);
  for (let i = 0; i < n; i++) {
    if (la[i] !== lb[i]) d += 1;
  }
  return d;
}

export function idsToPruneAfterInsert(
  existingIdsOldestFirst: string[],
  keep = KEEP,
): string[] {
  const excess = existingIdsOldestFirst.length - keep;
  if (excess <= 0) return [];
  return existingIdsOldestFirst.slice(0, excess);
}

export async function saveBlogRevision(
  sql: SqlRunner,
  input: {
    postId: string;
    title: string;
    description: string;
    bodyMd: string;
    kind: "explicit" | "autosave";
    lastAutosaveAt?: Date | null;
    now?: Date;
  },
): Promise<void> {
  const now = input.now ?? new Date();
  if (input.kind === "autosave" && input.lastAutosaveAt) {
    if (now.getTime() - input.lastAutosaveAt.getTime() < AUTOSAVE_GAP_MS) {
      return;
    }
  }

  await sql.query(
    `INSERT INTO blog_post_revisions (post_id, title, description, body_md, saved_at)
     VALUES ($1::uuid, $2, $3, $4, $5)`,
    [input.postId, input.title, input.description, input.bodyMd, now.toISOString()],
  );

  const old = await sql.query(
    `SELECT id FROM blog_post_revisions
     WHERE post_id = $1::uuid
     ORDER BY saved_at ASC`,
    [input.postId],
  );
  const ids = old.map((r) => String(r.id));
  const prune = idsToPruneAfterInsert(ids, KEEP);
  if (prune.length > 0) {
    await sql.query(
      `DELETE FROM blog_post_revisions WHERE id = ANY($1::uuid[])`,
      [prune],
    );
  }
}

export async function listBlogRevisions(
  sql: SqlRunner,
  postId: string,
  limit = 20,
): Promise<RevisionRow[]> {
  const rows = await sql.query(
    `SELECT id, post_id, title, description, body_md, saved_at
     FROM blog_post_revisions
     WHERE post_id = $1::uuid
     ORDER BY saved_at DESC
     LIMIT $2`,
    [postId, limit],
  );
  return rows.map(rowToRevision);
}

export async function getBlogRevision(
  sql: SqlRunner,
  revisionId: string,
): Promise<RevisionRow | null> {
  const rows = await sql.query(
    `SELECT id, post_id, title, description, body_md, saved_at
     FROM blog_post_revisions
     WHERE id = $1::uuid
     LIMIT 1`,
    [revisionId],
  );
  const row = rows[0];
  return row ? rowToRevision(row) : null;
}