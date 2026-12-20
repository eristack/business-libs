"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import {
  autosaveBlogAction,
  checkSlugAction,
  deleteBlogAction,
  listRevisionsAction,
  publishBlogAction,
  saveBlogDraftAction,
  tagSuggestionsAction,
  unpublishBlogAction,
} from "@/app/admin/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import {
  MarkdownEditor,
  type EditorViewMode,
} from "@/components/admin/markdown-editor";
import { PostStatusBadge } from "@/components/admin/post-status-badge";
import { Sparkline } from "@/components/admin/sparkline";
import { useAdminToast } from "@/components/admin/admin-toast";
import { postStatus, type PostStatus } from "@/lib/admin/blog-admin";
import type { PostAnalytics } from "@/lib/admin/blog-analytics";
import {
  editorSnapshotFromFields,
  editorSnapshotsEqual,
  type EditorSnapshot,
} from "@/lib/admin/editor-snapshot";
import { revisionDiffLines } from "@/lib/admin/revisions";
import { suggestSlugFromTitle } from "@/lib/admin/slug";
import { normalizeTag, parseTags, tagLabel } from "@/lib/blog/tags";
import { localizedSiteUrl } from "@/lib/site-config";

function scheduledAtFromPublished(published_at: string | null): string {
  if (published_at && new Date(published_at) > new Date()) {
    return published_at.slice(0, 16);
  }
  return "";
}

function snapshotFromInitial(initial: BlogEditorInitial): EditorSnapshot {
  return editorSnapshotFromFields({
    title: initial.title,
    slug: initial.slug,
    locale: initial.locale,
    description: initial.description,
    tags: parseTags(initial.tags),
    author: initial.author,
    body: initial.body_md,
    scheduledAt: scheduledAtFromPublished(initial.published_at),
  });
}
export type BlogEditorInitial = {
  id?: string;
  title: string;
  slug: string;
  locale: string;
  description: string;
  tags: string[];
  author: string;
  body_md: string;
  published_at: string | null;
  analytics?: PostAnalytics | null;
  translationId?: string | null;
};

const LOCAL_KEY = "admin-blog-draft-new";

export function BlogEditor({ initial }: { initial: BlogEditorInitial }) {
  const { push } = useAdminToast();
  const [title, setTitle] = useState(initial.title);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [locale, setLocale] = useState(initial.locale);
  const [description, setDescription] = useState(initial.description);
  const [tags, setTags] = useState<string[]>(() => parseTags(initial.tags));
  const [tagInput, setTagInput] = useState("");
  const [author, setAuthor] = useState(initial.author);
  const [body, setBody] = useState(initial.body_md);
  const [scheduledAt, setScheduledAt] = useState(() =>
    scheduledAtFromPublished(initial.published_at),
  );
  const [viewMode, setViewMode] = useState<EditorViewMode>("split");
  const [savedSnapshot, setSavedSnapshot] = useState<EditorSnapshot>(() =>
    snapshotFromInitial(initial),
  );
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [slugOk, setSlugOk] = useState<boolean | null>(null);
  const [localBanner, setLocalBanner] = useState(
    () =>
      !initial.id &&
      typeof window !== "undefined" &&
      Boolean(localStorage.getItem(LOCAL_KEY)),
  );
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [revisions, setRevisions] = useState<
    { id: string; saved_at: string; title: string; body_md: string; description: string }[]
  >([]);
  const lastAutosave = useRef<string | null>(null);

  const status: PostStatus = useMemo(
    () =>
      postStatus(
        initial.published_at ? new Date(initial.published_at) : null,
      ),
    [initial.published_at],
  );

  const currentSnapshot = useMemo(
    () =>
      editorSnapshotFromFields({
        title,
        slug,
        locale,
        description,
        tags,
        author,
        body,
        scheduledAt,
      }),
    [title, slug, locale, description, tags, author, body, scheduledAt],
  );

  const dirty = useMemo(
    () => !editorSnapshotsEqual(currentSnapshot, savedSnapshot),
    [currentSnapshot, savedSnapshot],
  );

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (!dirty) return;
    if (initial.id) {
      const t = window.setTimeout(async () => {
        setSaveState("saving");
        const res = await autosaveBlogAction({
          id: initial.id!,
          title,
          slug,
          locale,
          description,
          author,
          tags,
          bodyMd: body,
          lastAutosaveAt: lastAutosave.current,
        });
        if (res.ok) {
          setSaveState("saved");
          setSavedAt(new Date(res.savedAt ?? Date.now()));
          lastAutosave.current = res.savedAt ?? new Date().toISOString();
          setSavedSnapshot(currentSnapshot);
        } else if (res.error) setSaveState("idle");
      }, 2000);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      localStorage.setItem(
        LOCAL_KEY,
        JSON.stringify({ title, slug, locale, description, tags, author, body }),
      );
    }, 2000);
    return () => window.clearTimeout(t);
  }, [dirty, initial.id, currentSnapshot, title, slug, locale, description, author, tags, body]);

  useEffect(() => {
    const t = window.setTimeout(async () => {
      if (!isValidSlugLocal(slug)) {
        setSlugOk(false);
        return;
      }
      const r = await checkSlugAction({ locale, slug, excludeId: initial.id });
      setSlugOk(r.available);
    }, 300);
    return () => window.clearTimeout(t);
  }, [slug, locale, initial.id]);

  useEffect(() => {
    if (initial.id) {
      listRevisionsAction(initial.id).then((r) => {
        if (r.revisions) setRevisions(r.revisions);
      });
    }
  }, [initial.id]);

  const validation = useMemo(() => {
    const errs: string[] = [];
    if (!title.trim()) errs.push("Title required");
    if (!slug.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errs.push("Valid slug required");
    if (!description.trim() || description.length > 300) errs.push("Description 1–300 chars");
    if (!body.trim()) errs.push("Body required to publish");
    return errs;
  }, [title, slug, description, body]);

  const [draftState, draftAction, draftPending] = useActionState(saveBlogDraftAction, undefined);
  const [pubState, pubAction, pubPending] = useActionState(publishBlogAction, undefined);

  useEffect(() => {
    if (draftState?.ok) {
      push("Draft saved");
      queueMicrotask(() => {
        setSavedSnapshot(currentSnapshot);
        setSaveState("saved");
        setSavedAt(new Date());
      });
    }
    if (draftState?.error) push(draftState.error, "err");
    if (pubState?.error) push(pubState.error, "err");
  }, [draftState, pubState, push, currentSnapshot]);

  const publicUrl = localizedSiteUrl(locale, `blog/${slug}`);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="min-w-0 flex-1">
        {localBanner ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
            <span>Recover unsaved local draft?</span>
            <div className="flex gap-2">
              <button
                type="button"
                className="text-[var(--accent-text)]"
                onClick={() => {
                  const raw = localStorage.getItem(LOCAL_KEY);
                  if (!raw) return;
                  const data = JSON.parse(raw) as BlogEditorInitial;
                  setTitle(data.title ?? "");
                  setSlug(data.slug ?? "");
                  setBody(
                    typeof data.body_md === "string"
                      ? data.body_md
                      : String((data as { body?: string }).body ?? ""),
                  );
                  setDescription(data.description ?? "");
                  setTags(data.tags ?? []);
                  setLocalBanner(false);
                }}
              >
                Restore
              </button>
              <button type="button" onClick={() => setLocalBanner(false)}>
                Dismiss
              </button>
            </div>
          </div>
        ) : null}

        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(suggestSlugFromTitle(e.target.value));
          }}
          placeholder="Post title"
          className="mb-4 w-full border-0 bg-transparent text-3xl font-semibold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand-primary)]"
        />

        <MarkdownEditor
          value={body}
          onChange={setBody}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />
      </div>

      <aside className="w-full shrink-0 lg:w-80">
        <Inspector
          initialId={initial.id}
          status={status}
          saveState={saveState}
          savedAt={savedAt}
          scheduledAt={scheduledAt}
          setScheduledAt={setScheduledAt}
          slug={slug}
          slugOk={slugOk}
          locale={locale}
          setLocale={setLocale}
          setSlug={setSlug}
          setSlugTouched={setSlugTouched}
          title={title}
          description={description}
          setDescription={setDescription}
          tags={tags}
          setTags={setTags}
          tagInput={tagInput}
          setTagInput={setTagInput}
          author={author}
          setAuthor={setAuthor}
          publicUrl={publicUrl}
          translationId={initial.translationId ?? null}
          analytics={initial.analytics}
          validation={validation}
          revisions={revisions}
          body={body}
          onRestoreRevision={(r) => {
            setTitle(r.title);
            setDescription(r.description);
            setBody(r.body_md);
            push("Revision loaded (not saved yet)");
          }}
          draftAction={draftAction}
          pubAction={pubAction}
          draftPending={draftPending}
          pubPending={pubPending}
          draftState={draftState}
          pubState={pubState}
          formFields={{ title, slug, locale, description, author, body, tags }}
          onPublish={() => setConfirmPublish(true)}
          onDelete={() => setConfirmDelete(true)}
          dirty={dirty}
        />
      </aside>

      <ConfirmDialog
        open={confirmPublish}
        title="Publish post?"
        description="This will make the post visible when its publish time is reached."
        confirmLabel="Publish"
        onConfirm={() => {
          setConfirmPublish(false);
          (document.getElementById("publish-form") as HTMLFormElement | null)?.requestSubmit();
        }}
        onCancel={() => setConfirmPublish(false)}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete post?"
        description="This cannot be undone."
        destructive
        confirmLabel="Delete"
        onConfirm={() => {
          setConfirmDelete(false);
          (document.getElementById("delete-form") as HTMLFormElement | null)?.requestSubmit();
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

function isValidSlugLocal(slug: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 120;
}

function Inspector(props: {
  initialId?: string;
  status: PostStatus;
  saveState: string;
  savedAt: Date | null;
  scheduledAt: string;
  setScheduledAt: (v: string) => void;
  slug: string;
  slugOk: boolean | null;
  locale: string;
  setLocale: (v: string) => void;
  setSlug: (v: string) => void;
  setSlugTouched: (v: boolean) => void;
  title: string;
  description: string;
  setDescription: (v: string) => void;
  tags: string[];
  setTags: (v: string[]) => void;
  tagInput: string;
  setTagInput: (v: string) => void;
  author: string;
  setAuthor: (v: string) => void;
  publicUrl: string;
  translationId: string | null;
  analytics?: PostAnalytics | null;
  validation: string[];
  revisions: { id: string; saved_at: string; title: string; body_md: string; description: string }[];
  body: string;
  onRestoreRevision: (r: { title: string; description: string; body_md: string }) => void;
  draftAction: (fd: FormData) => void;
  pubAction: (fd: FormData) => void;
  draftPending: boolean;
  pubPending: boolean;
  draftState: { error?: string } | undefined;
  pubState: { error?: string } | undefined;
  formFields: {
    title: string;
    slug: string;
    locale: string;
    description: string;
    author: string;
    body: string;
    tags: string[];
  };
  onPublish: () => void;
  onDelete: () => void;
  dirty: boolean;
}) {
  const [suggestions, setSuggestions] = useState<{ tag: string; count: number }[]>([]);
  const section = "rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)]";

  useEffect(() => {
    tagSuggestionsAction(props.tagInput).then(setSuggestions);
  }, [props.tagInput]);

  const hiddenFields = (
    <>
      {props.initialId ? <input type="hidden" name="id" value={props.initialId} /> : null}
      <input type="hidden" name="title" value={props.formFields.title} />
      <input type="hidden" name="slug" value={props.formFields.slug} />
      <input type="hidden" name="locale" value={props.formFields.locale} />
      <input type="hidden" name="description" value={props.formFields.description} />
      <input type="hidden" name="author" value={props.formFields.author} />
      <input type="hidden" name="body_md" value={props.formFields.body} />
      <input type="hidden" name="tags" value={props.formFields.tags.join(",")} />
      {props.initialId ? <input type="hidden" name="redirect" value="0" /> : null}
      {props.scheduledAt ? (
        <input type="hidden" name="scheduled_at" value={new Date(props.scheduledAt).toISOString()} />
      ) : null}
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      <details open className={section}>
        <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Status</summary>
        <div className="space-y-3 border-t border-[var(--border)] px-3 py-3 text-sm">
          <PostStatusBadge status={props.status} />
          <p className="text-xs text-[var(--muted)]">
            {props.saveState === "saving"
              ? "Saving…"
              : props.dirty
                ? "Unsaved changes"
                : props.savedAt
                  ? `Saved ${props.savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Up to date"}
          </p>
          <label className="flex flex-col gap-1 text-xs">
            Schedule (optional)
            <input
              type="datetime-local"
              value={props.scheduledAt}
              onChange={(e) => props.setScheduledAt(e.target.value)}
              className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1"
            />
          </label>
          <form action={props.draftAction} className="flex flex-col gap-2">
            {hiddenFields}
            <button
              type="submit"
              disabled={props.draftPending}
              className="rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--surface-raised)]"
            >
              {props.draftPending ? "Saving…" : "Save draft"}
            </button>
          </form>
          <form id="publish-form" action={props.pubAction}>
            {hiddenFields}
            <button
              type="button"
              disabled={props.pubPending || props.validation.length > 0}
              onClick={props.onPublish}
              className="w-full rounded-[var(--radius-control)] bg-[var(--brand-primary-action)] px-3 py-1.5 text-sm text-[var(--on-primary)] disabled:opacity-50"
            >
              {props.pubPending ? "Publishing…" : props.status === "published" ? "Update" : "Publish"}
            </button>
          </form>
          {props.validation.length > 0 ? (
            <ul className="list-inside list-disc text-xs text-[var(--muted)]">
              {props.validation.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          ) : null}
          {props.initialId ? (
            <form action={unpublishBlogAction}>
              <input type="hidden" name="id" value={props.initialId} />
              <input type="hidden" name="locale" value={props.locale} />
              <input type="hidden" name="slug" value={props.slug} />
              <button type="submit" className="text-xs text-[var(--accent-text)]">
                Unpublish
              </button>
            </form>
          ) : null}
        </div>
      </details>

      <details open className={section}>
        <summary className="cursor-pointer px-3 py-2 text-sm font-medium">URL</summary>
        <div className="space-y-2 border-t border-[var(--border)] px-3 py-3 text-sm">
          <input
            value={props.slug}
            onChange={(e) => {
              props.setSlugTouched(true);
              props.setSlug(e.target.value);
            }}
            className="w-full rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 font-mono text-xs"
            aria-invalid={props.slugOk === false}
          />
          {props.slugOk === false ? (
            <p className="text-xs text-red-400">Slug taken or invalid</p>
          ) : props.slugOk ? (
            <p className="text-xs text-emerald-400">Slug available</p>
          ) : null}
          <button
            type="button"
            className="text-xs text-[var(--accent-text)]"
            onClick={() => props.setSlug(suggestSlugFromTitle(props.title))}
          >
            Regenerate from title
          </button>
          <p className="break-all font-mono text-xs text-[var(--muted)]">{props.publicUrl}</p>
        </div>
      </details>

      <details className={section}>
        <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Author</summary>
        <div className="border-t border-[var(--border)] px-3 py-3">
          <input
            value={props.author}
            onChange={(e) => props.setAuthor(e.target.value)}
            className="w-full rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 text-sm"
          />
        </div>
      </details>

      <details className={section}>
        <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Language</summary>
        <div className="border-t border-[var(--border)] px-3 py-3 text-sm">
          <select
            value={props.locale}
            onChange={(e) => props.setLocale(e.target.value)}
            className="w-full rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1"
          >
            <option value="en">en</option>
            <option value="id">id</option>
          </select>
          {props.translationId ? (
            <Link
              href={`/admin/blog/${props.translationId}`}
              className="mt-2 block text-xs text-[var(--accent-text)]"
            >
              Open translation
            </Link>
          ) : null}
        </div>
      </details>

      <details className={section}>
        <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Tags</summary>
        <div className="border-t border-[var(--border)] px-3 py-3">
          <div className="mb-2 flex flex-wrap gap-1">
            {props.tags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => props.setTags(props.tags.filter((x) => x !== t))}
                className="rounded-full bg-[var(--surface-raised)] px-2 py-0.5 text-xs"
              >
                {tagLabel(t)} ×
              </button>
            ))}
          </div>
          <input
            value={props.tagInput}
            onChange={(e) => props.setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                const tag = normalizeTag(props.tagInput);
                if (tag) props.setTags(parseTags([...props.tags, tag]));
                props.setTagInput("");
              } else if (e.key === "Backspace" && !props.tagInput && props.tags.length) {
                props.setTags(props.tags.slice(0, -1));
              }
            }}
            placeholder="Add tag"
            className="w-full rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 text-sm"
          />
          {suggestions.length > 0 ? (
            <ul className="mt-2 text-xs text-[var(--muted)]">
              {suggestions.map((s) => (
                <li key={s.tag}>
                  <button
                    type="button"
                    onClick={() => props.setTags(parseTags([...props.tags, s.tag]))}
                  >
                    {tagLabel(s.tag)} ({s.count})
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </details>

      <details className={section}>
        <summary className="cursor-pointer px-3 py-2 text-sm font-medium">SEO</summary>
        <div className="space-y-2 border-t border-[var(--border)] px-3 py-3 text-sm">
          <textarea
            value={props.description}
            onChange={(e) => props.setDescription(e.target.value)}
            rows={3}
            maxLength={300}
            className="w-full rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 text-sm"
          />
          <p className={`text-xs ${props.description.length < 50 || props.description.length > 160 ? "text-amber-400" : "text-[var(--muted)]"}`}>
            {props.description.length}/300 (aim 50–160 for meta)
          </p>
          <div className="rounded border border-[var(--border)] p-2 text-xs">
            <p className="text-[var(--accent-text)]">{props.title || "Title"}</p>
            <p className="text-[var(--muted)]">{props.publicUrl}</p>
            <p>{props.description || "Description preview"}</p>
          </div>
        </div>
      </details>

      {props.analytics ? (
        <details className={section}>
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Analytics</summary>
          <div className="space-y-2 border-t border-[var(--border)] px-3 py-3 text-xs">
            <p>7d: {props.analytics.views7} views / {props.analytics.uniques7} uniques</p>
            <p>30d: {props.analytics.views30} views / {props.analytics.uniques30} uniques</p>
            <Sparkline values={props.analytics.daily30.map((d) => d.views)} className="text-[var(--brand-primary)]" />
          </div>
        </details>
      ) : null}

      {props.revisions.length > 0 ? (
        <details className={section}>
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Revisions</summary>
          <ul className="max-h-40 overflow-auto border-t border-[var(--border)] px-3 py-2 text-xs">
            {props.revisions.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-1">
                <span>{new Date(r.saved_at).toLocaleString()}</span>
                <span className="text-[var(--muted)]">
                  {revisionDiffLines(props.body, r.body_md)} lines
                </span>
                <button
                  type="button"
                  className="text-[var(--accent-text)]"
                  onClick={() => props.onRestoreRevision(r)}
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {props.initialId ? (
        <details className={section}>
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-red-400">Danger zone</summary>
          <form id="delete-form" action={deleteBlogAction} className="border-t border-[var(--border)] px-3 py-3">
            <input type="hidden" name="id" value={props.initialId} />
            <input type="hidden" name="locale" value={props.locale} />
            <input type="hidden" name="slug" value={props.slug} />
            <button type="button" onClick={props.onDelete} className="text-sm text-red-400">
              Delete post
            </button>
          </form>
        </details>
      ) : null}
    </div>
  );
}