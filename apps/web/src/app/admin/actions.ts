"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  deleteBlogPost,
  getBlogPostById,
  publishBlogPost,
  unpublishBlogPost,
  upsertBlogPost,
} from "@/lib/admin/blog-admin";
import {
  checkSlugAvailable,
  duplicateBlogPost,
  listTagSuggestions,
} from "@/lib/admin/blog-list";
import { getAdminConfig } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";
import { getSqlRunner } from "@/lib/admin/db";
import { listBlogRevisions, saveBlogRevision } from "@/lib/admin/revisions";
import { isValidSlug } from "@/lib/admin/slug";
import { parseTags } from "@/lib/blog/tags";
import {
  ADMIN_SESSION_COOKIE,
  SESSION_TTL_MS,
  signSessionToken,
  verifyPassword,
} from "@/lib/admin/session";
import {
  checkLoginThrottle,
  clearLoginThrottle,
  recordLoginFailure,
} from "@/lib/admin/throttle";
import { renderBlogMarkdownHtml } from "@/lib/markdown-html";

async function requireAdmin(): Promise<
  | { sessionSecret: string }
  | { error: string }
> {
  const config = getAdminConfig();
  if (config.mode === "disabled") return { error: config.message };
  const ok = await readAdminSession(config.sessionSecret);
  if (!ok) return { error: "Not signed in." };
  return { sessionSecret: config.sessionSecret };
}

function clientIp(headerStore: Headers): string {
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return headerStore.get("x-real-ip")?.trim() || "unknown";
}

function revalidateBlogPaths(locale: string, slug: string) {
  revalidatePath(`/${locale}/blog`);
  revalidatePath(`/${locale}/blog/${slug}`);
  revalidatePath("/feed.xml");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/blog");
}

export async function adminLoginAction(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const config = getAdminConfig();
  if (config.mode === "disabled") {
    return { error: config.message };
  }

  const headerStore = await headers();
  const ip = clientIp(headerStore);
  const throttle = checkLoginThrottle(ip);
  if (!throttle.allowed) {
    const minutes = Math.ceil(throttle.retryAfterMs / 60_000);
    return {
      error: `Too many failed attempts. Try again in about ${minutes} minute(s).`,
    };
  }

  const password = String(formData.get("password") ?? "");
  if (!verifyPassword(password, config.password)) {
    recordLoginFailure(ip);
    return { error: "Invalid password." };
  }

  clearLoginThrottle(ip);
  const token = signSessionToken({
    secret: config.sessionSecret,
    now: () => Date.now(),
  });
  const jar = await cookies();
  jar.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  const config = getAdminConfig();
  if (config.mode === "disabled") return;
  const jar = await cookies();
  jar.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: 0,
  });
  redirect("/admin");
}

let previewGen = 0;

export async function previewMarkdownAction(
  markdown: string,
): Promise<{ html?: string; error?: string; generation?: number }> {
  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error };
  const generation = ++previewGen;
  const trimmed = markdown.slice(0, 200_000);
  const html = await renderBlogMarkdownHtml(trimmed);
  return { html, generation };
}

export type SaveBlogState = {
  error?: string;
  ok?: boolean;
  id?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: string;
};

export async function saveBlogDraftAction(
  _prev: SaveBlogState | undefined,
  formData: FormData,
): Promise<SaveBlogState> {
  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error };

  const sql = getSqlRunner();
  if (!sql) return { error: "Connect DATABASE_URL to save blog posts." };

  const parsed = parseBlogForm(formData, { mode: "draft" });
  if (!parsed.ok) return parsed;

  const result = await upsertBlogPost(sql, parsed.input);
  if (!result.ok) return { error: result.error };

  if (parsed.input.id) {
    await saveBlogRevision(sql, {
      postId: result.id,
      title: parsed.input.title,
      description: parsed.input.description,
      bodyMd: parsed.input.bodyMd,
      kind: "explicit",
    });
  }

  revalidateBlogPaths(parsed.input.locale, parsed.input.slug);
  const redirectAfter = String(formData.get("redirect") ?? "1") !== "0";
  if (redirectAfter) redirect(`/admin/blog/${result.id}`);
  return { ok: true, id: result.id, savedAt: new Date().toISOString() };
}

export async function autosaveBlogAction(input: {
  id: string;
  title: string;
  slug: string;
  locale: string;
  description: string;
  author: string;
  tags: string[];
  bodyMd: string;
  lastAutosaveAt?: string | null;
}): Promise<SaveBlogState> {
  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error };
  const sql = getSqlRunner();
  if (!sql) return { error: "Database unavailable." };

  if (!input.id) return { error: "Missing post id." };
  const parsed = validateBlogFields({
    title: input.title,
    slug: input.slug,
    locale: input.locale,
    description: input.description,
    author: input.author,
    tags: input.tags,
    bodyMd: input.bodyMd,
    mode: "draft",
  });
  if (!parsed.ok) return parsed;

  const result = await upsertBlogPost(sql, {
    id: input.id,
    ...parsed.input,
    publishedAt: undefined,
  });
  if (!result.ok) return { error: result.error };

  await saveBlogRevision(sql, {
    postId: input.id,
    title: parsed.input.title,
    description: parsed.input.description,
    bodyMd: parsed.input.bodyMd,
    kind: "autosave",
    lastAutosaveAt: input.lastAutosaveAt
      ? new Date(input.lastAutosaveAt)
      : null,
  });

  return { ok: true, id: input.id, savedAt: new Date().toISOString() };
}

export async function publishBlogAction(
  _prev: SaveBlogState | undefined,
  formData: FormData,
): Promise<SaveBlogState> {
  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error };
  const sql = getSqlRunner();
  if (!sql) return { error: "Connect DATABASE_URL to save blog posts." };

  const parsed = parseBlogForm(formData, { mode: "publish" });
  if (!parsed.ok) return parsed;

  const scheduleRaw = String(formData.get("scheduled_at") ?? "").trim();
  let publishedAt: Date | null | undefined = undefined;
  if (scheduleRaw) {
    const d = new Date(scheduleRaw);
    if (Number.isNaN(d.getTime())) {
      return { error: "Invalid schedule date." };
    }
    publishedAt = d;
  } else if (!parsed.input.id) {
    publishedAt = new Date();
  }

  const result = await upsertBlogPost(sql, {
    ...parsed.input,
    publishedAt,
  });
  if (!result.ok) return { error: result.error };

  if (!scheduleRaw || (publishedAt && publishedAt <= new Date())) {
    await publishBlogPost(sql, result.id);
  } else if (publishedAt) {
    await sql.query(
      `UPDATE blog_posts SET published_at = $2, updated_at = now() WHERE id = $1::uuid`,
      [result.id, publishedAt.toISOString()],
    );
  }

  await saveBlogRevision(sql, {
    postId: result.id,
    title: parsed.input.title,
    description: parsed.input.description,
    bodyMd: parsed.input.bodyMd,
    kind: "explicit",
  });

  revalidateBlogPaths(parsed.input.locale, parsed.input.slug);
  redirect(`/admin/blog/${result.id}`);
}

export async function unpublishBlogAction(formData: FormData): Promise<void> {
  const gate = await requireAdmin();
  if ("error" in gate) return;
  const sql = getSqlRunner();
  if (!sql) return;
  const id = String(formData.get("id") ?? "");
  const locale = String(formData.get("locale") ?? "en");
  const slug = String(formData.get("slug") ?? "");
  if (!id) return;
  await unpublishBlogPost(sql, id);
  revalidateBlogPaths(locale, slug);
  revalidatePath(`/admin/blog/${id}`);
}

export async function deleteBlogAction(formData: FormData): Promise<void> {
  const gate = await requireAdmin();
  if ("error" in gate) return;
  const sql = getSqlRunner();
  if (!sql) return;
  const id = String(formData.get("id") ?? "");
  const locale = String(formData.get("locale") ?? "en");
  const slug = String(formData.get("slug") ?? "");
  if (!id) return;
  await deleteBlogPost(sql, id);
  revalidateBlogPaths(locale, slug);
  redirect("/admin/blog");
}

export async function checkSlugAction(input: {
  locale: string;
  slug: string;
  excludeId?: string;
}): Promise<{ available: boolean; error?: string }> {
  const gate = await requireAdmin();
  if ("error" in gate) return { available: false, error: gate.error };
  if (!isValidSlug(input.slug)) return { available: false };
  const sql = getSqlRunner();
  if (!sql) return { available: false, error: "No database." };
  const available = await checkSlugAvailable(
    sql,
    input.locale,
    input.slug,
    input.excludeId,
  );
  return { available };
}

export async function duplicateBlogAction(
  formData: FormData,
): Promise<{ id?: string; error?: string }> {
  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error };
  const sql = getSqlRunner();
  if (!sql) return { error: "No database." };
  const id = String(formData.get("id") ?? "");
  const newId = await duplicateBlogPost(sql, id);
  if (!newId) return { error: "Post not found." };
  revalidatePath("/admin/blog");
  redirect(`/admin/blog/${newId}`);
}

export async function bulkBlogAction(formData: FormData): Promise<void> {
  const gate = await requireAdmin();
  if ("error" in gate) return;
  const sql = getSqlRunner();
  if (!sql) return;
  const action = String(formData.get("bulk_action") ?? "");
  const ids = formData.getAll("ids").map(String).filter(Boolean);
  if (ids.length === 0) return;

  for (const id of ids) {
    const post = await getBlogPostById(sql, id);
    if (!post) continue;
    if (action === "delete") {
      await deleteBlogPost(sql, id);
      revalidateBlogPaths(post.locale, post.slug);
    } else if (action === "publish") {
      await publishBlogPost(sql, id);
      revalidateBlogPaths(post.locale, post.slug);
    } else if (action === "unpublish") {
      await unpublishBlogPost(sql, id);
      revalidateBlogPaths(post.locale, post.slug);
    }
  }
  revalidatePath("/admin/blog");
}

export async function tagSuggestionsAction(
  prefix: string,
): Promise<{ tag: string; count: number }[]> {
  const gate = await requireAdmin();
  if ("error" in gate) return [];
  const sql = getSqlRunner();
  if (!sql) return [];
  return listTagSuggestions(sql, prefix);
}

export async function listRevisionsAction(postId: string) {
  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error, revisions: [] };
  const sql = getSqlRunner();
  if (!sql) return { revisions: [] };
  const revisions = await listBlogRevisions(sql, postId);
  return {
    revisions: revisions.map((r) => ({
      id: r.id,
      saved_at: r.saved_at.toISOString(),
      title: r.title,
      body_md: r.body_md,
      description: r.description,
    })),
  };
}

type BlogFieldsInput = Omit<Parameters<typeof upsertBlogPost>[1], "id" | "publishedAt">;

function validateBlogFields(input: {
  title: string;
  slug: string;
  locale: string;
  description: string;
  author: string;
  tags: string[];
  bodyMd: string;
  mode: "draft" | "publish";
}): { ok: true; input: BlogFieldsInput } | ({ ok: false } & SaveBlogState) {
  const fieldErrors: Record<string, string> = {};
  if (!input.title.trim() || input.title.length > 240) {
    fieldErrors.title = "Title is required (max 240 chars).";
  }
  if (!isValidSlug(input.slug)) {
    fieldErrors.slug = "Slug must be lowercase letters, numbers, and hyphens.";
  }
  if (input.locale !== "en" && input.locale !== "id") {
    fieldErrors.locale = "Locale must be en or id.";
  }
  if (!input.description.trim() || input.description.length > 300) {
    fieldErrors.description = "Description is required (1–300 chars).";
  }
  if (input.author.length > 120) fieldErrors.author = "Author is too long.";
  if (input.bodyMd.length > 500_000) fieldErrors.body = "Body is too long.";
  if (input.mode === "publish" && !input.bodyMd.trim()) {
    fieldErrors.body = "Body is required to publish.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, error: "Fix validation errors." };
  }

  return {
    ok: true,
    input: {
      slug: input.slug.trim(),
      locale: input.locale.trim(),
      title: input.title.trim(),
      description: input.description.trim(),
      bodyMd: input.bodyMd,
      author: input.author.trim() || "Eristack",
      tags: parseTags(input.tags),
    },
  };
}

function parseBlogForm(
  formData: FormData,
  opts: { mode: "draft" | "publish" },
): { ok: true; input: Parameters<typeof upsertBlogPost>[1] } | ({ ok: false } & SaveBlogState) {
  const id = String(formData.get("id") ?? "").trim() || undefined;
  const title = String(formData.get("title") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const locale = String(formData.get("locale") ?? "");
  const description = String(formData.get("description") ?? "");
  const author = String(formData.get("author") ?? "Eristack");
  const bodyMd = String(formData.get("body_md") ?? "");
  const tagsRaw = String(formData.get("tags") ?? "");
  const tags = parseTags(tagsRaw);

  const validated = validateBlogFields({
    title,
    slug,
    locale,
    description,
    author,
    tags,
    bodyMd,
    mode: opts.mode,
  });
  if (!validated.ok) return validated;

  const publishedAt: Date | null | undefined =
    opts.mode === "publish" ? (id ? undefined : new Date()) : id ? undefined : null;

  return {
    ok: true,
    input: {
      id,
      ...validated.input,
      publishedAt,
    },
  };
}