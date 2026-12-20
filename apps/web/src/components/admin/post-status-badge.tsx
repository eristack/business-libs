import type { PostStatus } from "@/lib/admin/blog-admin";

const STYLES: Record<PostStatus, string> = {
  draft: "bg-[var(--surface-raised)] text-[var(--muted)]",
  published: "bg-emerald-950/50 text-emerald-300",
  scheduled: "bg-amber-950/50 text-amber-300",
};

export function PostStatusBadge({ status }: { status: PostStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STYLES[status]}`}
    >
      {status}
    </span>
  );
}