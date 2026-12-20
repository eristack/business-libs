"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/lib/site-config";

export function ContactCta({ className }: { className?: string }) {
  const t = useTranslations("cta");
  const label = t("workWithErista");
  const { kind, href } = siteConfig.contact;

  if (kind === "form") {
    return (
      <Button asChild className={className} size="sm">
        <Link href="/work-with-us">{label}</Link>
      </Button>
    );
  }

  if (kind === "mailto") {
    const mailto =
      href.startsWith("mailto:") ? href : `mailto:${href || siteConfig.supportEmail}`;
    return (
      <Button asChild className={className} size="sm">
        <a href={mailto}>{label}</a>
      </Button>
    );
  }

  return (
    <Button asChild className={className} size="sm">
      <a href={href} target="_blank" rel="noreferrer">
        {label}
      </a>
    </Button>
  );
}