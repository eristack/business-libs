import type { NextRequest } from "next/server";
import { insertPageView } from "@/lib/admin/analytics";
import {
  dailyVisitorSalt,
  detectDevice,
  extractReferrerHost,
  isBotUserAgent,
  localeFromPath,
  visitorHash,
} from "@/lib/admin/collect";
import { getSqlRunner } from "@/lib/admin/db";
import { siteConfig } from "@/lib/site-config";

function siteHosts(): string[] {
  try {
    const host = new URL(siteConfig.url).hostname;
    return [host, "localhost", "127.0.0.1"];
  } catch {
    return ["localhost", "127.0.0.1"];
  }
}

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.text();
    if (raw.length > 2048) {
      return new Response(null, { status: 204 });
    }

    let body: { path?: unknown; referrer?: unknown };
    try {
      body = JSON.parse(raw) as { path?: unknown; referrer?: unknown };
    } catch {
      return new Response(null, { status: 204 });
    }

    const path =
      typeof body.path === "string" && body.path.startsWith("/")
        ? body.path.slice(0, 512)
        : null;
    if (!path || path.startsWith("/admin")) {
      return new Response(null, { status: 204 });
    }

    const ua = request.headers.get("user-agent") ?? "";
    if (isBotUserAgent(ua)) {
      return new Response(null, { status: 204 });
    }

    const sql = getSqlRunner();
    if (!sql) {
      return new Response(null, { status: 204 });
    }

    const referrer =
      typeof body.referrer === "string" ? body.referrer.slice(0, 1024) : null;
    const referrerHost = extractReferrerHost(referrer, siteHosts());
    const country = request.headers.get("x-vercel-ip-country")?.slice(0, 8) ?? null;
    const device = detectDevice(ua);
    const locale = localeFromPath(path);
    const utcDay = new Date().toISOString().slice(0, 10);
    const salt = dailyVisitorSalt(
      process.env.ADMIN_SESSION_SECRET,
      utcDay,
    );
    const hash = visitorHash(salt, clientIp(request), ua);

    await insertPageView(sql, {
      day: utcDay,
      path,
      locale,
      referrerHost,
      country,
      device,
      visitorHash: hash,
    });
  } catch {
    // always 204
  }

  return new Response(null, { status: 204 });
}