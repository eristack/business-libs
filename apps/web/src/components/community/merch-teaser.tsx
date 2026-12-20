import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function MerchTeaser() {
  const t = await getTranslations("community.merchTeaser");

  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-border pt-5">
      <p className="text-sm text-muted">{t("text")}</p>
      <Link
        href="/merch"
        className="type-data text-[var(--brand-primary)] hover:underline"
      >
        {t("link")} →
      </Link>
    </div>
  );
}