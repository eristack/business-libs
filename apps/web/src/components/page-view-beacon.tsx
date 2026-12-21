"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function PageViewBeacon() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === "development") return;
    if (typeof navigator !== "undefined" && navigator.doNotTrack === "1") {
      return;
    }
    if (!pathname || pathname.startsWith("/admin")) return;
    if (last.current === pathname) return;
    last.current = pathname;

    const payload = JSON.stringify({
      path: pathname,
      referrer: typeof document !== "undefined" ? document.referrer : "",
    });

    const url = "/api/collect";
    let sent = false;
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      sent = navigator.sendBeacon(
        url,
        new Blob([payload], { type: "application/json" }),
      );
    }
    if (!sent) {
      void fetch(url, {
        method: "POST",
        body: payload,
        headers: { "Content-Type": "application/json" },
        keepalive: true,
      });
    }
  }, [pathname]);

  return null;
}