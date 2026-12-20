import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { siteData } from "@/lib/site-data";

export async function RoadmapOpenWork() {
  const t = await getTranslations("roadmap.openWork");

  const byPriority = new Map<number, typeof siteData.roadmap>();
  for (const item of siteData.roadmap) {
    const list = byPriority.get(item.priority) ?? [];
    list.push(item);
    byPriority.set(item.priority, list);
  }
  const priorities = [...byPriority.keys()].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-10">
      {priorities.map((priority) => (
        <section key={priority}>
          <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {t("priorityLabel", { priority })}
          </h3>
          <ul className="mt-4 flex flex-col gap-3">
            {byPriority.get(priority)!.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-border bg-card px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{item.kind}</Badge>
                  {item.package ? (
                    <Badge variant="outline" className="font-mono text-xs">
                      {item.package}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-foreground">
                  {item.title}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-sm text-muted-foreground">{t("footnote")}</p>
    </div>
  );
}