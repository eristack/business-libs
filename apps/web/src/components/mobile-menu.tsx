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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-neutral/80 data-[state=closed]:animate-out data-[state=open]:animate-in" />
        <Dialog.Content className="fixed inset-0 z-50 flex flex-col bg-neutral outline-none data-[state=closed]:animate-out data-[state=open]:animate-in">
          <div className="container-page flex h-16 items-center justify-between border-b border-rule">
            <Dialog.Title className="sr-only">{t("menu")}</Dialog.Title>
            <span className="font-serif text-2xl italic">Eristack</span>
            <Dialog.Close asChild>
              <button
                type="button"
                className="font-mono text-xs uppercase tracking-wide"
              >
                {t("close")}
              </button>
            </Dialog.Close>
          </div>
          <div className="container-page flex flex-1 flex-col py-8">
            <nav className="flex flex-col gap-3" aria-label="Mobile">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "font-serif text-[2.75rem] leading-tight text-foreground no-underline",
                    pathname.startsWith(item.href) && "underline underline-offset-4",
                  )}
                >
                  {t(item.key)}
                </Link>
              ))}
            </nav>
            <hr className="rule-strong my-6" role="presentation" />
            <div className="flex flex-wrap items-center gap-4">
              <LocaleSwitch />
              <ThemeToggle />
            </div>
            <ContactCta className="mt-8 w-full justify-center" />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}