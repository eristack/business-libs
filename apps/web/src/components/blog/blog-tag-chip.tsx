import { Link } from "@/i18n/navigation";
import { tagLabel } from "@/lib/blog/tags";
import { cn } from "@/lib/cn";

type BlogTagChipProps = {
  tag: string;
  className?: string;
};

export function BlogTagChip({ tag, className }: BlogTagChipProps) {
  return (
    <Link
      href={{ pathname: "/blog", query: { tag } }}
      className={cn("blog-tag-pill", className)}
    >
      {tagLabel(tag)}
    </Link>
  );
}