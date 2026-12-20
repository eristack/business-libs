import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TCell,
  THead,
  THeaderCell,
  TRow,
} from "@/components/ui/data-table";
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
    <div className="flex flex-col gap-6">
      <Table>
        <THead>
          <tr>
            <THeaderCell>{t("columns.priority")}</THeaderCell>
            <THeaderCell>{t("columns.id")}</THeaderCell>
            <THeaderCell>{t("columns.title")}</THeaderCell>
            <THeaderCell className="hidden md:table-cell">
              {t("columns.kind")}
            </THeaderCell>
            <THeaderCell className="hidden md:table-cell">
              {t("columns.package")}
            </THeaderCell>
          </tr>
        </THead>
        {priorities.map((priority, groupIndex) => (
          <tbody
            key={priority}
            className={groupIndex > 0 ? "border-t-2 border-border" : undefined}
          >
            {byPriority.get(priority)!.map((item) => (
              <TRow key={item.id}>
                <TCell className="type-data text-muted">{priority}</TCell>
                <TCell className="font-mono text-[13px]">{item.id}</TCell>
                <TCell className="text-foreground">{item.title}</TCell>
                <TCell priority="low">
                  <Badge>{item.kind}</Badge>
                </TCell>
                <TCell priority="low" className="font-mono text-[13px] text-muted">
                  {item.package ?? "—"}
                </TCell>
              </TRow>
            ))}
          </tbody>
        ))}
      </Table>
      <p className="text-sm text-muted">{t("footnote")}</p>
    </div>
  );
}