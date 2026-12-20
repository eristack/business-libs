import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export const ADMIN_SESSION_COOKIE = "eristack_admin_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type SessionDeps = {
  secret: string;
  now: () => number;
};

function hmacSig(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("base64url");
}

export function signSessionToken(deps: SessionDeps): string {
  const exp = Math.floor((deps.now() + SESSION_TTL_MS) / 1000);
  const nonce = randomBytes(16).toString("base64url");
  const body = `${exp}.${nonce}`;
  const sig = hmacSig(deps.secret, body);
  return `${body}.${sig}`;
}

export type VerifyResult =
  | { ok: true; exp: number }
  | { ok: false; reason: "malformed" | "expired" | "bad-sig" };

export function verifySessionToken(
  token: string,
  deps: SessionDeps,
): VerifyResult {
  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, reason: "malformed" };
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || !nonce || !sig) {
    return { ok: false, reason: "malformed" };
  }
  const body = `${expStr}.${nonce}`;
  const expected = hmacSig(deps.secret, body);
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: "bad-sig" };
  }
  if (exp * 1000 <= deps.now()) return { ok: false, reason: "expired" };
  return { ok: true, exp };
}

export function sha256Digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function verifyPassword(
  password: string,
  expectedPassword: string,
): boolean {
  const a = sha256Digest(password);
  const b = sha256Digest(expectedPassword);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}