import { Link } from "@/i18n/navigation";
import { tagLabel } from "@/lib/blog/tags";
import { cn } from "@/lib/cn";

type BlogTagPillProps = {
  tag: string;
  active?: boolean;
  count?: number;
  className?: string;
};

export function BlogTagPill({ tag, active, count, className }: BlogTagPillProps) {
  const label = tagLabel(tag);
  const text = count != null ? `${label} (${count})` : label;

  return (
    <Link
      href={
        active
          ? "/blog"
          : { pathname: "/blog", query: { tag } }
      }
      className={cn("blog-tag-pill", className)}
      data-active={active ? "true" : undefined}
      aria-current={active ? "true" : undefined}
    >
      {text}
    </Link>
  );
}