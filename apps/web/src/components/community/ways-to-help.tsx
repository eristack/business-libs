import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { siteConfig } from "@/lib/site-config";

const CARD_KEYS = ["star", "contribute", "ticket", "sponsor"] as const;

export async function WaysToHelp() {
  const t = await getTranslations("community.ways");

  const linkTags = {
    contributing: (chunks: ReactNode) => (
      <a
        href={`${siteConfig.github}/blob/main/CONTRIBUTING.md`}
        className="text-primary underline-offset-4 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {chunks}
      </a>
    ),
    issues: (chunks: ReactNode) => (
      <a
        href={`${siteConfig.github}/issues`}
        className="text-primary underline-offset-4 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {chunks}
      </a>
    ),
    ticketgen: (chunks: ReactNode) => (
      <code className="rounded bg-surface-raised px-1 py-0.5 font-mono text-xs">
        {chunks}
      </code>
    ),
    email: (chunks: ReactNode) => (
      <a
        href={`mailto:${siteConfig.partnersEmail}`}
        className="text-primary underline-offset-4 hover:underline"
      >
        {chunks}
      </a>
    ),
    github: (chunks: ReactNode) => (
      <a
        href={siteConfig.github}
        className="text-primary underline-offset-4 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {chunks}
      </a>
    ),
    npm: (chunks: ReactNode) => (
      <a
        href={siteConfig.npmOrg}
        className="text-primary underline-offset-4 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {chunks}
      </a>
    ),
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {CARD_KEYS.map((key) => (
        <Card key={key}>
          <CardHeader>
            <CardTitle className="text-base">{t(`${key}.title`)}</CardTitle>
            <CardDescription className="text-[15px] leading-relaxed">
              {t.rich(`${key}.body`, linkTags)}
            </CardDescription>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}