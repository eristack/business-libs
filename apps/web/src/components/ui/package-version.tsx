import { cn } from "@/lib/cn";
import { releasedVersionPrefix } from "@/lib/package-version";

type PackageVersionProps = {
  version: string;
  /** Localized label for unpublished packages (version 0.0.0). */
  newLabel: string;
  className?: string;
};

export function PackageVersion({ version, newLabel, className }: PackageVersionProps) {
  const released = releasedVersionPrefix(version);

  if (released) {
    return <span className={cn("type-data text-muted", className)}>{released}</span>;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-border px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-muted",
        className,
      )}
    >
      {newLabel}
    </span>
  );
}

export function packageVersionForMeta(version: string, newLabel: string): string {
  const released = releasedVersionPrefix(version);
  return released ?? newLabel;
}