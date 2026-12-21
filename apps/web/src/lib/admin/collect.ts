import { createHash } from "node:crypto";

const BOT_UA_RE =
  /bot|crawl|spider|slurp|archiver|wget|curl\/|python-requests|headless|phantom|preview|facebookexternalhit|linkedinbot|discordbot|telegrambot|whatsapp|google-inspectiontool|bytespider|petalbot|semrush|ahrefs|mj12bot|dotbot|yandex|baiduspider/i;

export type DeviceKind = "desktop" | "mobile" | "tablet";

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BOT_UA_RE.test(userAgent);
}

export function detectDevice(userAgent: string): DeviceKind {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/.test(ua)) {
    return "tablet";
  }
  if (/mobi|iphone|ipod|android.*mobile|windows phone/.test(ua)) {
    return "mobile";
  }
  return "desktop";
}

export function extractReferrerHost(
  referrer: string | null | undefined,
  siteHosts: readonly string[],
): string | null {
  if (!referrer || !referrer.trim()) return null;
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (!host) return null;
  const normalizedSite = new Set(
    siteHosts.map((h) => h.replace(/^www\./, "").toLowerCase()),
  );
  const refHost = host.replace(/^www\./, "");
  if (normalizedSite.has(refHost) || normalizedSite.has(host)) {
    return null;
  }
  return refHost;
}

export function localeFromPath(path: string): string | null {
  const match = path.match(/^\/(en|id)(?:\/|$)/);
  return match ? match[1] : null;
}

export function dailyVisitorSalt(
  sessionSecret: string | undefined,
  utcDate: string,
): string {
  const base =
    sessionSecret && sessionSecret.length >= 32
      ? sessionSecret
      : "eristack-pageview-salt";
  return createHash("sha256").update(`${base}:${utcDate}`, "utf8").digest("hex");
}

export function visitorHash(
  dailySalt: string,
  ip: string,
  userAgent: string,
): string {
  return createHash("sha256")
    .update(`${dailySalt}:${ip}:${userAgent}`, "utf8")
    .digest("hex");
}