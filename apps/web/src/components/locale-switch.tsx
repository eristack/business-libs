"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";

type LocaleSwitchProps = {
  className?: string;
};

export function LocaleSwitch({ className }: LocaleSwitchProps) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("common");
  const tNav = useTranslations("nav");

  const switchLocale = (next: Locale) => {
    if (next !== locale) {
      router.replace(pathname, { locale: next });
    }
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 font-mono text-xs tracking-wide",
        className,
      )}
      role="group"
      aria-label={tNav("locale")}
    >
      {routing.locales.map((loc, index) => (
        <span key={loc} className="inline-flex items-center gap-1">
          {index > 0 ? <span className="text-muted" aria-hidden>/</span> : null}
          <button
            type="button"
            onClick={() => switchLocale(loc)}
            className={cn(
              "border-0 bg-transparent p-0 font-inherit text-inherit",
              loc === locale
                ? "text-foreground underline underline-offset-2"
                : "text-muted hover:text-foreground",
            )}
            aria-current={loc === locale ? "true" : undefined}
          >
            {loc === "en" ? t("localeEn") : t("localeId")}
          </button>
        </span>
      ))}
    </div>
  );
}