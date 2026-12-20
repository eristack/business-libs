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
        "inline-flex items-center gap-0.5 rounded-full border border-border bg-surface p-0.5 text-xs",
        className,
      )}
      role="group"
      aria-label={tNav("locale")}
    >
      {routing.locales.map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => switchLocale(loc)}
          className={cn(
            "rounded-full border-0 px-2.5 py-1 font-medium transition-colors",
            loc === locale
              ? "bg-surface-raised text-foreground shadow-sm"
              : "bg-transparent text-muted hover:text-foreground",
          )}
          aria-current={loc === locale ? "true" : undefined}
        >
          {loc === "en" ? t("localeEn") : t("localeId")}
        </button>
      ))}
    </div>
  );
}