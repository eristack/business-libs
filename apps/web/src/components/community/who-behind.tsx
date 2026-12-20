import { getTranslations } from "next-intl/server";
import { maintainers } from "@/lib/community-content";
import { siteConfig } from "@/lib/site-config";

export async function WhoBehind() {
  const t = await getTranslations("community.behind");

  return (
    <ul className="divide-y divide-border">
      <li className="grid grid-cols-1 gap-3 py-5 sm:grid-cols-12 sm:gap-6">
        <div className="sm:col-span-3">
          <p className="type-display-m text-[1.75rem]">{t("erista.title")}</p>
          <p className="type-data mt-1 text-muted">{t("erista.role")}</p>
        </div>
        <p className="text-base leading-relaxed text-muted sm:col-span-7">
          {t("erista.body")}
        </p>
        <p className="type-data sm:col-span-2 sm:text-right">
          <a
            href={siteConfig.erista}
            className="text-[var(--brand-primary)] hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            erista.id
          </a>
        </p>
      </li>
      {maintainers.map((person) => (
        <li
          key={person.name}
          className="grid grid-cols-1 gap-3 py-5 sm:grid-cols-12 sm:gap-6"
        >
          <div className="sm:col-span-3">
            <p className="type-display-m text-[1.75rem]">{person.name}</p>
            <p className="type-data mt-1 text-muted">{person.role}</p>
          </div>
          <p className="text-base leading-relaxed text-muted sm:col-span-7">
            {t(person.bioKey)}
          </p>
          <p className="type-data sm:col-span-2 sm:text-right">
            <a
              href={person.github}
              className="text-[var(--brand-primary)] hover:underline"
              target="_blank"
              rel="noreferrer"
            >
              github.com/eristack
            </a>
          </p>
        </li>
      ))}
    </ul>
  );
}