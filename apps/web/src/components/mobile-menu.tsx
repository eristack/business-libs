"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ContactCta } from "@/components/contact-cta";
import { LocaleSwitch } from "@/components/locale-switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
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

type MobileMenuProps = {
  className?: string;
};

export function MobileMenu({ className }: MobileMenuProps) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("lg:hidden", className)}
          aria-label={t("menu")}
        >
          {t("menu")}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-neutral/80 backdrop-blur-sm data-[state=closed]:animate-out data-[state=open]:animate-in" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(100%,20rem)] flex-col border-l border-border bg-surface-raised shadow-xl outline-none data-[state=closed]:animate-out data-[state=open]:animate-in">
          <div className="flex h-16 items-center justify-between border-b border-border px-5">
            <Dialog.Title className="text-base font-semibold">
              {tCommon("siteName")}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-full px-3 py-1.5 text-sm text-muted hover:bg-surface hover:text-foreground"
              >
                {t("close")}
              </button>
            </Dialog.Close>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto px-5 py-6">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-[var(--radius-control)] px-3 py-2.5 text-base text-foreground no-underline hover:bg-surface",
                    pathname.startsWith(item.href) && "bg-surface font-medium",
                  )}
                >
                  {t(item.key)}
                </Link>
              ))}
            </nav>
            <div className="my-6 border-t border-border" role="presentation" />
            <div className="flex flex-wrap items-center gap-3">
              <LocaleSwitch />
              <ThemeToggle />
            </div>
            <ContactCta className="mt-6 w-full justify-center" />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}