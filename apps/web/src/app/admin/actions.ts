"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  deleteBlogPost,
  publishBlogPost,
  unpublishBlogPost,
  upsertBlogPost,
} from "@/lib/admin/blog-admin";
import { getAdminConfig } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";
import { getSqlRunner } from "@/lib/admin/db";
import { isValidSlug } from "@/lib/admin/slug";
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

async function requireAdmin(): Promise<{
  sessionSecret: string;
} | { error: string }> {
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

export async function previewMarkdownAction(
  markdown: string,
): Promise<{ html?: string; error?: string }> {
  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error };
  const trimmed = markdown.slice(0, 200_000);
  const html = await renderBlogMarkdownHtml(trimmed);
  return { html };
}

export type SaveBlogState = { error?: string; ok?: boolean };

export async function saveBlogDraftAction(
  _prev: SaveBlogState | undefined,
  formData: FormData,
): Promise<SaveBlogState> {
  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error };

  const sql = getSqlRunner();
  if (!sql) return { error: "Connect DATABASE_URL to save blog posts." };

  const parsed = parseBlogForm(formData, { mode: "draft" });
  if ("error" in parsed) return { error: parsed.error };

  const result = await upsertBlogPost(sql, parsed.input);
  if (!result.ok) return { error: result.error };

  revalidateBlogPaths(parsed.input.locale, parsed.input.slug);
  redirect(`/admin/blog/${result.id}`);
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
  if ("error" in parsed) return { error: parsed.error };

  const result = await upsertBlogPost(sql, parsed.input);
  if (!result.ok) return { error: result.error };
  await publishBlogPost(sql, result.id);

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
  redirect(`/admin/blog/${id}`);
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

function parseBlogForm(
  formData: FormData,
  opts: { mode: "draft" | "publish" },
):
  | {
      input: Parameters<typeof upsertBlogPost>[1];
    }
  | { error: string } {
  const id = String(formData.get("id") ?? "").trim() || undefined;
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const locale = String(formData.get("locale") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const author = String(formData.get("author") ?? "Eristack").trim() || "Eristack";
  const bodyMd = String(formData.get("body_md") ?? "");
  const tagsRaw = String(formData.get("tags") ?? "").trim();
  const tags = tagsRaw
    ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 20)
    : [];

  if (!title || title.length > 240) return { error: "Title is required (max 240 chars)." };
  if (!isValidSlug(slug)) return { error: "Slug must be lowercase letters, numbers, and hyphens." };
  if (locale !== "en" && locale !== "id") return { error: "Locale must be en or id." };
  if (!description || description.length > 500) {
    return { error: "Description is required (max 500 chars)." };
  }
  if (author.length > 120) return { error: "Author is too long." };
  if (bodyMd.length > 500_000) return { error: "Body is too long." };

  const publishedAt: Date | null | undefined =
    opts.mode === "publish" ? (id ? undefined : new Date()) : id ? undefined : null;

  return {
    input: {
      id,
      slug,
      locale,
      title,
      description,
      bodyMd,
      author,
      tags,
      publishedAt,
    },
  };
}