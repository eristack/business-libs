"use client";

import { useMounted, useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

type ThemeToggleProps = {
  className?: string;
};

export function ThemeToggle({ className }: ThemeToggleProps) {
  const mounted = useMounted();
  const { resolved, setTheme } = useTheme();
  const t = useTranslations("common");

  const isDark = mounted ? resolved === "dark" : true;

  const toggle = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const label = isDark ? t("themeLight") : t("themeDark");

  return (
    <button
      type="button"
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full border border-transparent bg-transparent text-muted transition-colors duration-120 hover:border-border hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-text)]",
        className,
      )}
      onClick={toggle}
      aria-label={label}
      title={label}
      suppressHydrationWarning
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {isDark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
          </>
        ) : (
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        )}
      </svg>
    </button>
  );
}
