import assert from "node:assert/strict";
import {
  dailyVisitorSalt,
  isBotUserAgent,
  visitorHash,
} from "../src/lib/admin/collect.ts";
import {
  editorSnapshotFromFields,
  editorSnapshotsEqual,
} from "../src/lib/admin/editor-snapshot.ts";
import {
  calloutBlock,
  continueListOnEnter,
  toggleWrap,
  wordCount,
} from "../src/lib/admin/editor-ops.ts";
import { formatRelativeTime } from "../src/lib/admin/relative-time.ts";
import {
  idsToPruneAfterInsert,
  revisionDiffLines,
} from "../src/lib/admin/revisions.ts";
import { isValidSlug, suggestSlugFromTitle } from "../src/lib/admin/slug.ts";
import {
  SESSION_TTL_MS,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "../src/lib/admin/session.ts";
import { formatTrend, trendPercent } from "../src/lib/admin/trends.ts";

const secret = "x".repeat(32);
const now = () => 1_700_000_000_000;

const token = signSessionToken({ secret, now });
assert.equal(verifySessionToken(token, { secret, now }).ok, true);

assert.equal(isValidSlug("hello-world"), true);
assert.equal(suggestSlugFromTitle("Hello World!"), "hello-world");

const salt = dailyVisitorSalt(secret, "2025-01-01");
assert.equal(visitorHash(salt, "1.2.3.4", "Mozilla/5.0").length, 64);

assert.equal(toggleWrap("hello", { start: 0, end: 5 }, "**", "**").text, "**hello**");
assert.equal(calloutBlock("note"), "> [!NOTE]\n> ");
assert.ok(continueListOnEnter("- item", 6)?.text.includes("- "));

const snap = editorSnapshotFromFields({
  title: "A",
  slug: "a",
  locale: "en",
  description: "d",
  tags: ["typescript"],
  author: "E",
  body: "body",
  scheduledAt: "",
});
assert.equal(editorSnapshotsEqual(snap, { ...snap }), true);
assert.equal(editorSnapshotsEqual(snap, { ...snap, body: "x" }), false);

const rel = formatRelativeTime(new Date(Date.now() - 120_000));
assert.match(rel, /m ago/);

assert.equal(trendPercent(110, 100), 10);
assert.equal(formatTrend(trendPercent(0, 0)), "—");
assert.equal(revisionDiffLines("a\nb", "a\nc"), 1);
assert.deepEqual(idsToPruneAfterInsert(["a", "b", "c"], 2), ["a"]);

assert.equal(wordCount("one two three"), 3);

console.log("check-admin: ok");