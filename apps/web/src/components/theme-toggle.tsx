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

  const isDark = mounted ? resolved === "dark" : false;

  const toggle = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <button
      type="button"
      className={cn(
        "border-0 bg-transparent p-0 font-mono text-xs text-muted transition-colors duration-120 hover:text-foreground",
        className,
      )}
      onClick={toggle}
      aria-label={isDark ? t("themeLight") : t("themeDark")}
      suppressHydrationWarning
    >
      {mounted ? (isDark ? t("themeDark") : t("themeLight")) : t("themeLight")}
    </button>
  );
}