import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { packageVersionForMeta } from "@/components/ui/package-version";
import { getPackageRelease } from "@/lib/package-meta";
import { getPackage, packageDisplayTitle } from "@/lib/site-data";

export async function RoadmapShipped() {
  const t = await getTranslations("roadmap.shipped");
  const tc = await getTranslations("common");
  const schemaPkg = getPackage("schema");
  const prismaPkg = getPackage("prisma");
  const schemaVersion = schemaPkg ? getPackageRelease(schemaPkg).version : null;
  const prismaVersion = prismaPkg ? getPackageRelease(prismaPkg).version : null;
  const newLabel = tc("packageNew");

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="gap-2 p-6 pb-2">
          {schemaVersion && prismaVersion ? (
            <p className="type-data text-muted">
              {t("versionLine", {
                schemaVersion: packageVersionForMeta(schemaVersion, newLabel),
                prismaVersion: packageVersionForMeta(prismaVersion, newLabel),
              })}
            </p>
          ) : null}
          <CardTitle className="text-lg">{t("schemaPrisma.title")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-6 pt-2 text-[15px] leading-relaxed text-muted">
          <p>{t("schemaPrisma.body")}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-2">
            {schemaPkg ? (
              <Link href="/docs/schema" className="text-[var(--accent-text)] hover:underline">
                {packageDisplayTitle(schemaPkg)}
              </Link>
            ) : null}
            {prismaPkg ? (
              <Link href="/docs/prisma" className="text-[var(--accent-text)] hover:underline">
                {packageDisplayTitle(prismaPkg)}
              </Link>
            ) : null}
            <Link href="/blog/define-your-tables-once" className="text-[var(--accent-text)] hover:underline">
              {t("blogLink")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}