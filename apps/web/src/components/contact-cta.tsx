"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/lib/site-config";
import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";

type ContactCtaProps = {
  className?: string;
} & Pick<VariantProps<typeof buttonVariants>, "variant" | "size">;

export function ContactCta({
  className,
  variant = "accent",
  size = "sm",
}: ContactCtaProps) {
  const t = useTranslations("cta");
  const label = t("workWithErista");
  const { kind, href } = siteConfig.contact;

  if (kind === "form") {
    return (
      <Button asChild className={className} variant={variant} size={size}>
        <Link href="/work-with-us">{label}</Link>
      </Button>
    );
  }

  if (kind === "mailto") {
    const mailto =
      href.startsWith("mailto:") ? href : `mailto:${href || siteConfig.supportEmail}`;
    return (
      <Button asChild className={className} variant={variant} size={size}>
        <a href={mailto}>{label}</a>
      </Button>
    );
  }

  return (
    <Button asChild className={className} variant={variant} size={size}>
      <a href={href} target="_blank" rel="noreferrer">
        {label}
      </a>
    </Button>
  );
}