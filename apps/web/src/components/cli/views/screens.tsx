"use client";

import { RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { useCli } from "../cli-context";

// The app `scripts/build-cli-demo.mjs` builds, and what its templates call these things.
const DEMO = "/cli-demo/index.html";
const DATABASE = "acme-erp-backseat";
const LOCALE_KEY = "erp.locale";
const TOKEN_KEY = "erp.jwt";
const USER = { password: "smoke-password", username: "smoke" };

const button =
  "h-8 rounded-[var(--radius-control)] border border-border px-3 text-[13px] text-foreground transition-colors duration-150 hover:border-[var(--border-strong)]";

/** Type into a React input of the demo, as a visitor would. */
function fill(input: HTMLInputElement, value: string) {
  const view = input.ownerDocument.defaultView as (Window & typeof globalThis) | null;
  if (!view) return;
  Object.getOwnPropertyDescriptor(view.HTMLInputElement.prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new view.Event("input", { bubbles: true }));
}

function DemoFrame({ frame, title }: { frame: React.RefObject<HTMLIFrameElement | null>; title: string }) {
  const locale = useLocale();
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    // The demo starts in the language of this page.
    window.localStorage.setItem(LOCALE_KEY, locale);
    const timer = window.setTimeout(() => setReady(true));
    return () => window.clearTimeout(timer);
  }, [locale]);
  return ready ? (
    <iframe ref={frame} src={DEMO} title={title} className="block h-[32rem] w-full bg-white lg:h-full" />
  ) : null;
}

export function Screens() {
  const t = useTranslations("cliScreens");
  const { choose, picks } = useCli();
  const frame = React.useRef<HTMLIFrameElement>(null);
  /** Null while the old data is being removed. */
  const [run, setRun] = React.useState<number | null>(0);

  if (picks.frontend !== "react") {
    return (
      <div className="grid h-full min-h-80 place-items-center p-6">
        <div className="max-w-[46ch] text-center">
          <p className="text-sm leading-6 text-muted">{t("none")}</p>
          <button type="button" className={`${button} mt-4`} onClick={() => choose("frontend=react")}>
            {t("useReact")}
          </button>
        </div>
      </div>
    );
  }

  const signIn = () => {
    const page = frame.current?.contentDocument;
    const username = page?.querySelector<HTMLInputElement>("input[autocomplete=username]");
    const password = page?.querySelector<HTMLInputElement>("input[type=password]");
    if (!username || !password) return;
    fill(username, USER.username);
    fill(password, USER.password);
    // React needs a moment to take over the typed values.
    window.setTimeout(() => username.form?.requestSubmit(), 50);
  };
  const reset = () => {
    const next = (run ?? 0) + 1;
    setRun(null);
    window.localStorage.removeItem(TOKEN_KEY);
    // The frame has to let go of the database first.
    window.setTimeout(() => {
      const request = window.indexedDB.deleteDatabase(DATABASE);
      request.onsuccess = request.onerror = () => setRun(next);
    }, 100);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-2.5">
        <p className="min-w-0 flex-1 basis-80 text-[13px] leading-5 text-muted">
          {picks.buildOrder === "backseat-first" ? t("same") : t("backendFirst")}
          {picks.modules.length > 0 ? ` ${t("modules")}` : null}
        </p>
        <div className="flex gap-2">
          <button type="button" className={button} onClick={signIn}>
            {t("signIn")}
          </button>
          <button type="button" className={`${button} flex items-center gap-1.5`} onClick={reset}>
            <RotateCcw className="size-3.5" /> {t("reset")}
          </button>
        </div>
      </div>
      <div className="min-h-[32rem] flex-1 bg-white lg:min-h-0">
        {run === null ? null : <DemoFrame key={run} frame={frame} title={t("frame")} />}
      </div>
    </div>
  );
}
