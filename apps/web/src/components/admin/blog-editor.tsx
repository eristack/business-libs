"use client";

import { useActionState, useEffect, useState } from "react";
import {
  deleteBlogAction,
  previewMarkdownAction,
  publishBlogAction,
  saveBlogDraftAction,
  unpublishBlogAction,
} from "@/app/admin/actions";
import { suggestSlugFromTitle } from "@/lib/admin/slug";

export type BlogEditorInitial = {
  id?: string;
  title: string;
  slug: string;
  locale: string;
  description: string;
  tags: string;
  author: string;
  body_md: string;
};

export function BlogEditor({ initial }: { initial: BlogEditorInitial }) {
  const [title, setTitle] = useState(initial.title);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [body, setBody] = useState(initial.body_md);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewError, setPreviewError] = useState<string | undefined>();

  const [draftState, draftAction, draftPending] = useActionState(
    saveBlogDraftAction,
    undefined,
  );
  const [pubState, pubAction, pubPending] = useActionState(
    publishBlogAction,
    undefined,
  );

  useEffect(() => {
    const handle = window.setTimeout(async () => {
      const result = await previewMarkdownAction(body);
      if (result.error) {
        setPreviewError(result.error);
        setPreviewHtml("");
        return;
      }
      setPreviewError(undefined);
      setPreviewHtml(result.html ?? "");
    }, 400);
    return () => window.clearTimeout(handle);
  }, [body]);

  const stateError = draftState?.error || pubState?.error;

  return (
    <div className="flex flex-col gap-6">
      {stateError ? (
        <p className="text-sm text-red-400" role="alert">
          {stateError}
        </p>
      ) : null}
      <form className="flex flex-col gap-4">
        {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <label className="flex flex-col gap-1 text-sm">
          <span>Title</span>
          <input
            name="title"
            value={title}
            onChange={(e) => {
              const v = e.target.value;
              setTitle(v);
              if (!slugTouched) setSlug(suggestSlugFromTitle(v));
            }}
            required
            className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>Slug</span>
          <input
            name="slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            required
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>Locale</span>
          <select
            name="locale"
            defaultValue={initial.locale}
            className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2"
          >
            <option value="en">en</option>
            <option value="id">id</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>Description</span>
          <textarea
            name="description"
            defaultValue={initial.description}
            required
            rows={2}
            className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>Tags (comma separated)</span>
          <input
            name="tags"
            defaultValue={initial.tags}
            className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>Author</span>
          <input
            name="author"
            defaultValue={initial.author}
            className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2"
          />
        </label>
        <input type="hidden" name="body_md" value={body} />
        <EditorPreviewPair
          body={body}
          setBody={setBody}
          previewHtml={previewHtml}
          previewError={previewError}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            formAction={draftAction}
            disabled={draftPending || pubPending}
            className="rounded-[var(--radius-control)] border border-[var(--border)] px-4 py-2 hover:bg-[var(--surface-raised)]"
          >
            {draftPending ? "Saving…" : "Save draft"}
          </button>
          <button
            type="submit"
            formAction={pubAction}
            disabled={draftPending || pubPending}
            className="rounded-[var(--radius-control)] bg-[var(--brand-primary-action)] px-4 py-2 text-[var(--on-primary)]"
          >
            {pubPending ? "Publishing…" : "Publish"}
          </button>
        </div>
      </form>
      {initial.id ? (
        <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
          <form action={unpublishBlogAction}>
            <input type="hidden" name="id" value={initial.id} />
            <input type="hidden" name="locale" value={initial.locale} />
            <input type="hidden" name="slug" value={slug} />
            <button
              type="submit"
              className="rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-1.5 text-sm"
            >
              Unpublish
            </button>
          </form>
          <form
            action={deleteBlogAction}
            onSubmit={(e) => {
              if (!window.confirm("Delete this post permanently?")) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="id" value={initial.id} />
            <input type="hidden" name="locale" value={initial.locale} />
            <input type="hidden" name="slug" value={slug} />
            <button
              type="submit"
              className="rounded-[var(--radius-control)] border border-red-500/50 px-3 py-1.5 text-sm text-red-400"
            >
              Delete
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function EditorPreviewPair({
  body,
  setBody,
  previewHtml,
  previewError,
}: {
  body: string;
  setBody: (v: string) => void;
  previewHtml: string;
  previewError?: string;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <label className="flex flex-col gap-1 text-sm">
        <span>Markdown body</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={24}
          className="min-h-[20rem] rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--specimen-bg)] px-3 py-2 font-mono text-sm text-[var(--specimen-fg)] [tab-size:2]"
        />
      </label>
      <div className="flex flex-col gap-1 text-sm">
        <span>Preview</span>
        <div className="min-h-[20rem] overflow-auto rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          {previewError ? (
            <p className="text-red-400">{previewError}</p>
          ) : (
            <PreviewHtml html={previewHtml} />
          )}
        </div>
      </div>
    </div>
  );
}

function PreviewHtml({ html }: { html: string }) {
  if (!html) {
    return <p className="text-[var(--muted)]">Start writing to preview…</p>;
  }
  return (
    <div
      className="prose-docs text-[var(--foreground)]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}