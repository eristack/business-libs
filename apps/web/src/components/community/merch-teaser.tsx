import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function MerchTeaser() {
  const t = await getTranslations("community.merchTeaser");

  return (
    <p className="text-center text-sm text-muted-foreground">
      {t("text")}{" "}
      <Link
        href="/merch"
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        {t("link")}
      </Link>
    </p>
  );
}