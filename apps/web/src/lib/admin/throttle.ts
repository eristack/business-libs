type Entry = { failures: number; windowStart: number };

const store = new Map<string, Entry>();

const MAX_FAILURES = 5;
const WINDOW_MS = 10 * 60 * 1000;

export function checkLoginThrottle(
  key: string,
  now = Date.now(),
): { allowed: true } | { allowed: false; retryAfterMs: number } {
  const entry = store.get(key);
  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    return { allowed: true };
  }
  if (entry.failures >= MAX_FAILURES) {
    const retryAfterMs = WINDOW_MS - (now - entry.windowStart);
    return { allowed: false, retryAfterMs };
  }
  return { allowed: true };
}

export function recordLoginFailure(key: string, now = Date.now()): void {
  const entry = store.get(key);
  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    store.set(key, { failures: 1, windowStart: now });
    return;
  }
  entry.failures += 1;
}

export function clearLoginThrottle(key: string): void {
  store.delete(key);
}