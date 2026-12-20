import { getTranslations } from "next-intl/server";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { maintainers } from "@/lib/community-content";
import { siteConfig } from "@/lib/site-config";

export async function WhoBehind() {
  const t = await getTranslations("community.behind");

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("erista.title")}</CardTitle>
          <CardDescription className="text-[15px] leading-relaxed">
            {t("erista.body")}
          </CardDescription>
          <a
            href={siteConfig.erista}
            className="mt-2 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            erista.id
          </a>
        </CardHeader>
      </Card>
      {maintainers.map((person) => (
        <Card key={person.name}>
          <CardHeader>
            <CardTitle className="text-base">{person.name}</CardTitle>
            <CardDescription className="text-sm">
              {person.role} · {person.company}
            </CardDescription>
            <CardDescription className="text-[15px] leading-relaxed">
              {t(person.bioKey)}
            </CardDescription>
            <a
              href={person.github}
              className="mt-2 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
              target="_blank"
              rel="noreferrer"
            >
              github.com/eristack
            </a>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}