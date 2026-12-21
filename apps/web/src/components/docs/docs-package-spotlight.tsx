import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { DocPackageSlug } from "@/lib/docs";

const SPOTLIGHT_PACKAGES = ["schema", "prisma"] as const satisfies readonly DocPackageSlug[];

type SpotlightSlug = (typeof SPOTLIGHT_PACKAGES)[number];

function isSpotlightSlug(slug: DocPackageSlug): slug is SpotlightSlug {
  return (SPOTLIGHT_PACKAGES as readonly string[]).includes(slug);
}

type DocsPackageSpotlightProps = {
  packageSlug: DocPackageSlug;
};

export async function DocsPackageSpotlight({ packageSlug }: DocsPackageSpotlightProps) {
  if (!isSpotlightSlug(packageSlug)) return null;

  const t = await getTranslations(`docsPackageSpotlight.${packageSlug}`);
  const points = [t("point1"), t("point2"), t("point3")];

  return (
    <aside
      className="mt-10 rounded-[var(--radius-card)] border border-border bg-neutral px-5 py-5 sm:px-6"
      aria-labelledby={`docs-spotlight-${packageSlug}`}
    >
      <h2 id={`docs-spotlight-${packageSlug}`} className="type-title text-foreground">
        {t("title")}
      </h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-muted">
        {points.map((point, index) => (
          <li key={index}>{point}</li>
        ))}
      </ul>
      {packageSlug === "schema" ? (
        <p className="mt-4 text-sm">
          <Link href="/docs/prisma" className="text-[var(--accent-text)] hover:underline">
            {t("companionLink")}
          </Link>
        </p>
      ) : (
        <p className="mt-4 text-sm">
          <Link href="/docs/schema" className="text-[var(--accent-text)] hover:underline">
            {t("companionLink")}
          </Link>
        </p>
      )}
    </aside>
  );
}