import assert from "node:assert/strict";
import {
  dailyVisitorSalt,
  detectDevice,
  extractReferrerHost,
  isBotUserAgent,
  visitorHash,
} from "../src/lib/admin/collect.ts";
import { isValidSlug, suggestSlugFromTitle } from "../src/lib/admin/slug.ts";
import {
  SESSION_TTL_MS,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "../src/lib/admin/session.ts";

const secret = "x".repeat(32);
const now = () => 1_700_000_000_000;

const token = signSessionToken({ secret, now });
const ok = verifySessionToken(token, { secret, now });
assert.equal(ok.ok, true);

const tampered = token.slice(0, -2) + "xx";
assert.equal(verifySessionToken(tampered, { secret, now }).ok, false);

const t0 = 1_700_000_000_000;
const agingTok = signSessionToken({ secret, now: () => t0 });
assert.equal(
  verifySessionToken(agingTok, {
    secret,
    now: () => t0 + SESSION_TTL_MS + 1,
  }).ok,
  false,
);

assert.equal(
  verifySessionToken(token, { secret: "y".repeat(32), now }).ok,
  false,
);

assert.equal(verifyPassword("secret", "secret"), true);
assert.equal(verifyPassword("wrong", "secret"), false);

assert.equal(isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
assert.equal(
  isBotUserAgent(
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
  ),
  false,
);

assert.equal(
  detectDevice(
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
  ),
  "mobile",
);
assert.equal(
  detectDevice(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
  ),
  "desktop",
);

assert.equal(
  extractReferrerHost("https://google.com/search", ["eristack.dev"]),
  "google.com",
);
assert.equal(
  extractReferrerHost("https://www.eristack.dev/blog", ["eristack.dev"]),
  null,
);

assert.equal(isValidSlug("hello-world"), true);
assert.equal(isValidSlug("Hello"), false);
assert.equal(suggestSlugFromTitle("Hello World!"), "hello-world");

const salt = dailyVisitorSalt(secret, "2025-01-01");
const hash = visitorHash(salt, "1.2.3.4", "Mozilla/5.0");
assert.equal(hash.length, 64);

console.log("check-admin: ok");