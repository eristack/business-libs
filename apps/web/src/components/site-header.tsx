"use client";

import { useTranslations } from "next-intl";
import { ContactCta } from "@/components/contact-cta";
import { LocaleSwitch } from "@/components/locale-switch";
import { MobileMenu } from "@/components/mobile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

const navItems = [
  { key: "cli", href: "/cli" },
  { key: "docs", href: "/docs" },
  { key: "agents", href: "/agents" },
  { key: "philosophy", href: "/philosophy" },
  { key: "blog", href: "/blog" },
  { key: "community", href: "/community" },
  { key: "roadmap", href: "/roadmap" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-neutral/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-6 lg:gap-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2 text-foreground no-underline"
        >
          <span className="text-lg font-semibold tracking-tight">{tCommon("siteName")}</span>
          <span className="hidden text-sm text-muted sm:inline">{tCommon("byErista")}</span>
        </Link>

        <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Main">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-3 py-2 text-sm text-muted no-underline transition-colors duration-120 hover:bg-surface hover:text-foreground",
                  active && "bg-surface text-foreground",
                )}
              >
                {tNav(item.key)}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3 lg:gap-4">
          <LocaleSwitch className="hidden sm:inline-flex" />
          <ThemeToggle className="hidden sm:inline" />
          <ContactCta className="hidden lg:inline-flex" variant="accent" size="sm" />
          <MobileMenu className="lg:hidden" />
        </div>
      </div>
    </header>
  );
}