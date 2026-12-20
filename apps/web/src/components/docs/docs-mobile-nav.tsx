"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DocsNavTree } from "@/components/docs/docs-nav-tree";
import type { DocNavSection } from "@/lib/docs";

type DocsMobileNavProps = {
  sections: DocNavSection[];
  overviewLabel: string;
};

export function DocsMobileNav({
  sections,
  overviewLabel,
}: DocsMobileNavProps) {
  const t = useTranslations("docsNav");
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-8 lg:hidden">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button variant="outline" size="sm" className="w-full justify-between">
            {t("contents")}
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-neutral/80" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto border-t border-border bg-neutral p-5 outline-none">
            <div className="mb-4 flex items-center justify-between gap-4">
              <Dialog.Title className="type-label">{t("contents")}</Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="type-label text-[var(--brand-primary)] hover:underline"
                >
                  {t("close")}
                </button>
              </Dialog.Close>
            </div>
            <DocsNavTree
              sections={sections}
              overviewLabel={overviewLabel}
              onNavigate={() => setOpen(false)}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}