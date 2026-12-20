"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { ContactCta } from "@/components/contact-cta";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { siteConfig } from "@/lib/site-config";

const navItems = [
  { key: "docs", href: "/docs" },
  { key: "agents", href: "/agents" },
  { key: "philosophy", href: "/philosophy" },
  { key: "blog", href: "/blog" },
  { key: "community", href: "/community" },
  { key: "roadmap", href: "/roadmap" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const [mobileOpen, setMobileOpen] = useState(false);

  const switchLocale = (locale: Locale) => {
    router.replace(pathname, { locale });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-neutral/90 backdrop-blur-md supports-[backdrop-filter]:bg-neutral/80">
      <div className="container-page flex h-14 items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold tracking-tight text-foreground"
        >
          <span
            className="inline-flex size-8 items-center justify-center rounded-lg bg-primary-action text-sm font-bold text-on-primary shadow-sm"
            aria-hidden
          >
            E
          </span>
          {siteConfig.name}
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-foreground/10 text-foreground"
                    : "text-muted hover:text-foreground",
                )}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
                aria-label={t("locale")}
              >
                {t("locale")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {routing.locales.map((locale) => (
                <DropdownMenuItem
                  key={locale}
                  onSelect={() => switchLocale(locale)}
                >
                  {locale === "en" ? tCommon("localeEn") : tCommon("localeId")}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <ThemeToggle />
          <a
            href={siteConfig.github}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-transparent text-foreground transition-colors hover:border-border hover:bg-surface-raised"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
          >
            <BrandLogo
              icon="github"
              size={20}
              variant="brand"
              className="text-[#24292f] dark:text-[#f0f6fc]"
            />
          </a>
          <a
            href={siteConfig.npmOrg}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-transparent text-foreground transition-colors hover:border-border hover:bg-surface-raised"
            target="_blank"
            rel="noreferrer"
            aria-label="npm"
          >
            <BrandLogo
              icon="npm"
              size={20}
              variant="brand"
              className="text-[#c4302b] dark:text-[#cb3837]"
            />
          </a>
          <ContactCta className="hidden sm:inline-flex" />

          <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
            <Dialog.Trigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                aria-label={t("menu")}
              >
                <Menu className="size-5" aria-hidden />
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out" />
              <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(100%,20rem)] flex-col border-l border-border bg-popover p-4 shadow-lg outline-none data-[state=open]:animate-in data-[state=closed]:animate-out">
                <div className="flex items-center justify-between gap-2">
                  <Dialog.Title className="text-sm font-semibold text-foreground">
                    {t("menu")}
                  </Dialog.Title>
                  <Dialog.Close asChild>
                    <Button variant="ghost" size="sm" aria-label="Close menu">
                      <X className="size-5" aria-hidden />
                    </Button>
                  </Dialog.Close>
                </div>
                <nav
                  className="mt-4 flex flex-col gap-1"
                  aria-label="Mobile"
                >
                  {navItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent"
                    >
                      {t(item.key)}
                    </Link>
                  ))}
                </nav>
                <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("locale")}
                  </p>
                  {routing.locales.map((locale) => (
                    <Button
                      key={locale}
                      variant="outline"
                      size="sm"
                      className="justify-start"
                      onClick={() => {
                        switchLocale(locale);
                        setMobileOpen(false);
                      }}
                    >
                      {locale === "en"
                        ? tCommon("localeEn")
                        : tCommon("localeId")}
                    </Button>
                  ))}
                  <ContactCta className="w-full" />
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}