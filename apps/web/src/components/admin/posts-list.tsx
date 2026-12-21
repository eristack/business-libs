"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import {
  bulkBlogAction,
  deleteBlogAction,
  duplicateBlogAction,
  unpublishBlogAction,
} from "@/app/admin/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { PostStatusBadge } from "@/components/admin/post-status-badge";
import { useAdminToast } from "@/components/admin/admin-toast";
import type { BlogListRow } from "@/lib/admin/blog-list";
import { formatRelativeTime } from "@/lib/admin/relative-time";
import { tagLabel } from "@/lib/blog/tags";
import { localizedSiteUrl } from "@/lib/site-config";

export function PostsList({ rows }: { rows: BlogListRow[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { push } = useAdminToast();
  const router = useRouter();

  const toggle = (id: string) => {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const allChecked = rows.length > 0 && selected.size === rows.length;

  return (
    <>
      {selected.size > 0 ? (
        <form action={bulkBlogAction} className="mb-3 flex flex-wrap gap-2">
          {Array.from(selected).map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}
          <button
            type="submit"
            name="bulk_action"
            value="publish"
            className="rounded-[var(--radius-control)] border border-[var(--border)] px-2 py-1 text-xs"
          >
            Publish
          </button>
          <button
            type="submit"
            name="bulk_action"
            value="unpublish"
            className="rounded-[var(--radius-control)] border border-[var(--border)] px-2 py-1 text-xs"
          >
            Unpublish
          </button>
          <button
            type="submit"
            name="bulk_action"
            value="delete"
            className="rounded-[var(--radius-control)] border border-red-500/50 px-2 py-1 text-xs text-red-400"
          >
            Delete
          </button>
        </form>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--canvas)]">
            <tr className="border-b border-[var(--border)] text-[var(--muted)]">
              <th className="py-2 pr-2">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={() =>
                    setSelected(allChecked ? new Set() : new Set(rows.map((r) => r.id)))
                  }
                  aria-label="Select all"
                />
              </th>
              <th className="py-2 pr-3 font-normal">Title</th>
              <th className="py-2 pr-3 font-normal">Locale</th>
              <th className="py-2 pr-3 font-normal">Status</th>
              <th className="py-2 pr-3 font-normal">Tags</th>
              <th className="py-2 pr-3 font-normal">30d views</th>
              <th className="py-2 pr-3 font-normal">Updated</th>
              <th className="py-2 pr-3 font-normal">i18n</th>
              <th className="py-2 font-normal">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((post) => (
              <tr key={post.id} className="border-b border-[var(--border)]/60">
                <td className="py-2 pr-2">
                  <input
                    type="checkbox"
                    checked={selected.has(post.id)}
                    onChange={() => toggle(post.id)}
                    aria-label={`Select ${post.title}`}
                  />
                </td>
                <td className="max-w-[14rem] py-2 pr-3">
                  <Link
                    href={`/admin/blog/${post.id}`}
                    className="font-medium text-[var(--accent-text)] hover:underline"
                  >
                    {post.title}
                  </Link>
                  <p className="truncate font-mono text-xs text-[var(--muted)]">{post.slug}</p>
                </td>
                <td className="py-2 pr-3">
                  <span className="rounded bg-[var(--surface-raised)] px-1.5 py-0.5 font-mono text-xs">
                    {post.locale}
                  </span>
                </td>
                <td className="py-2 pr-3">
                  <PostStatusBadge status={post.status} />
                </td>
                <td className="py-2 pr-3">
                  <div className="flex max-w-[10rem] flex-wrap gap-1">
                    {post.tags.slice(0, 4).map((t) => (
                      <span key={t} className="rounded-full bg-[var(--surface-raised)] px-1.5 text-[10px]">
                        {tagLabel(t)}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-2 pr-3 font-mono text-xs">{post.views_30d}</td>
                <td className="py-2 pr-3 text-xs text-[var(--muted)]">
                  {formatRelativeTime(post.updated_at)}
                </td>
                <td className="py-2 pr-3 text-xs">
                  {post.translation_id ? (
                    <Link
                      href={`/admin/blog/${post.translation_id}`}
                      className="text-[var(--accent-text)]"
                    >
                      {post.translation_locale}
                    </Link>
                  ) : (
                    <Link
                      href={`/admin/blog/new?slug=${encodeURIComponent(post.slug)}&locale=${post.locale === "en" ? "id" : "en"}`}
                      className="text-[var(--muted)]"
                    >
                      + {post.locale === "en" ? "id" : "en"}
                    </Link>
                  )}
                </td>
                <td className="relative py-2">
                  <button
                    type="button"
                    className="rounded p-1 hover:bg-[var(--surface-raised)]"
                    aria-label="Row actions"
                    onClick={() => setMenuId(menuId === post.id ? null : post.id)}
                  >
                    <MoreHorizontal className="size-4" />
                  </button>
                  {menuId === post.id ? (
                    <div className="absolute right-0 z-20 mt-1 w-40 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] py-1 shadow-none">
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="block px-3 py-1.5 text-xs hover:bg-[var(--surface-raised)]"
                      >
                        Edit
                      </Link>
                      {post.status === "published" ? (
                        <a
                          href={localizedSiteUrl(post.locale, `blog/${post.slug}`)}
                          className="block px-3 py-1.5 text-xs hover:bg-[var(--surface-raised)]"
                        >
                          View live
                        </a>
                      ) : null}
                      <form
                        action={async (fd) => {
                          await duplicateBlogAction(fd);
                        }}
                      >
                        <input type="hidden" name="id" value={post.id} />
                        <button type="submit" className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[var(--surface-raised)]">
                          Duplicate
                        </button>
                      </form>
                      {post.status === "published" ? (
                        <form action={unpublishBlogAction}>
                          <input type="hidden" name="id" value={post.id} />
                          <input type="hidden" name="locale" value={post.locale} />
                          <input type="hidden" name="slug" value={post.slug} />
                          <button type="submit" className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[var(--surface-raised)]">
                            Unpublish
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[var(--surface-raised)]"
                          onClick={async () => {
                            push("Use editor to publish");
                            router.push(`/admin/blog/${post.id}`);
                          }}
                        >
                          Publish
                        </button>
                      )}
                      <button
                        type="button"
                        className="block w-full px-3 py-1.5 text-left text-xs text-red-400 hover:bg-[var(--surface-raised)]"
                        onClick={() => setDeleteId(post.id)}
                      >
                        Delete
                      </button>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete post?"
        destructive
        confirmLabel="Delete"
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          const post = rows.find((r) => r.id === deleteId);
          if (post) {
            const fd = new FormData();
            fd.set("id", post.id);
            fd.set("locale", post.locale);
            fd.set("slug", post.slug);
            deleteBlogAction(fd);
          }
          setDeleteId(null);
        }}
      />
    </>
  );
}