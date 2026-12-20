import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { DefinitionList } from "@/components/ui/definition-list";
import { siteConfig } from "@/lib/site-config";

const ITEM_KEYS = ["star", "contribute", "ticket", "sponsor"] as const;

export async function WaysToHelp() {
  const t = await getTranslations("community.ways");

  const linkTags = {
    contributing: (chunks: ReactNode) => (
      <a
        href={`${siteConfig.github}/blob/main/CONTRIBUTING.md`}
        className="text-[var(--brand-primary)] underline-offset-2 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {chunks}
      </a>
    ),
    issues: (chunks: ReactNode) => (
      <a
        href={`${siteConfig.github}/issues`}
        className="text-[var(--brand-primary)] underline-offset-2 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {chunks}
      </a>
    ),
    ticketgen: (chunks: ReactNode) => (
      <code className="rounded-sm bg-surface px-1.5 py-0.5 font-mono text-[0.9em]">
        {chunks}
      </code>
    ),
    email: (chunks: ReactNode) => (
      <a
        href={`mailto:${siteConfig.partnersEmail}`}
        className="text-[var(--brand-primary)] underline-offset-2 hover:underline"
      >
        {chunks}
      </a>
    ),
    github: (chunks: ReactNode) => (
      <a
        href={siteConfig.github}
        className="text-[var(--brand-primary)] underline-offset-2 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {chunks}
      </a>
    ),
    npm: (chunks: ReactNode) => (
      <a
        href={siteConfig.npmOrg}
        className="text-[var(--brand-primary)] underline-offset-2 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {chunks}
      </a>
    ),
  };

  const asideFor = (key: (typeof ITEM_KEYS)[number]) => {
    switch (key) {
      case "star":
        return (
          <a
            href={siteConfig.github}
            className="text-[var(--brand-primary)] uppercase hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            {t(`${key}.action`)}
          </a>
        );
      case "contribute":
        return (
          <a
            href={`${siteConfig.github}/blob/main/CONTRIBUTING.md`}
            className="text-[var(--brand-primary)] uppercase hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            {t(`${key}.action`)}
          </a>
        );
      case "ticket":
        return (
          <a
            href={`${siteConfig.github}/issues`}
            className="text-[var(--brand-primary)] uppercase hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            {t(`${key}.action`)}
          </a>
        );
      case "sponsor":
        return (
          <a
            href={`mailto:${siteConfig.partnersEmail}`}
            className="text-[var(--brand-primary)] uppercase hover:underline"
          >
            {t(`${key}.action`)}
          </a>
        );
    }
  };

  return (
    <DefinitionList
      items={ITEM_KEYS.map((key) => ({
        term: t(`${key}.title`),
        body: t.rich(`${key}.body`, linkTags),
        aside: asideFor(key),
      }))}
    />
  );
}