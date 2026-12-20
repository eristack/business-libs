import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Crumb = {
  href?: string;
  label: string;
};

type DocsBreadcrumbsProps = {
  items: Crumb[];
  className?: string;
};

export function DocsBreadcrumbs({ items, className }: DocsBreadcrumbsProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("type-label flex flex-wrap items-center gap-x-2 gap-y-1", className)}
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <span key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
            {index > 0 ? (
              <span className="text-muted" aria-hidden>
                /
              </span>
            ) : null}
            {item.href && !isLast ? (
              <Link href={item.href} className="text-muted hover:text-foreground">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? "text-foreground" : "text-muted"}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}