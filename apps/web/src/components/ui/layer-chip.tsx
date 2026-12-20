import { cn } from "@/lib/cn";
import { layerLabel } from "@/lib/labels";
import { packageLayerId, type SitePackage } from "@/lib/site-data";

type LayerChipProps = {
  pkg: Pick<SitePackage, "category" | "directory" | "slug">;
  className?: string;
};

function LayerChip({ pkg, className }: LayerChipProps) {
  const layer = packageLayerId(pkg as SitePackage);
  return (
    <span className={cn("layer-chip", className)} data-layer={layer}>
      <span className="layer-chip__dot" aria-hidden />
      {layerLabel(layer)}
    </span>
  );
}

export { LayerChip };