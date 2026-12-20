const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function formatRelativeTime(from: Date, now = new Date()): string {
  const ms = now.getTime() - from.getTime();
  if (ms < MIN) return "just now";
  if (ms < HOUR) {
    const m = Math.floor(ms / MIN);
    return `${m}m ago`;
  }
  if (ms < DAY) {
    const h = Math.floor(ms / HOUR);
    return `${h}h ago`;
  }
  if (ms < 7 * DAY) {
    const d = Math.floor(ms / DAY);
    return `${d}d ago`;
  }
  return from.toISOString().slice(0, 10);
}