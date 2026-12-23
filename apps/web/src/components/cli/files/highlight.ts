import type { HighlighterCore } from "shiki/core";
import { codeTheme } from "@/lib/code-theme";

export type Token = { text: string; light?: string; dark?: string; italic: boolean };

const LANGS = {
  css: () => import("shiki/langs/css.mjs"),
  dotenv: () => import("shiki/langs/dotenv.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  prisma: () => import("shiki/langs/prisma.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
} as const;

type Lang = keyof typeof LANGS;

const cache = new Map<string, Token[][]>();
const pending = new Set<string>();
const listeners = new Set<() => void>();
const loaded = new Set<string>();

let highlighter: HighlighterCore | null = null;
let loading: Promise<HighlighterCore> | null = null;

export function languageOf(path: string): Lang | null {
  if (path.endsWith(".tsx")) return "tsx";
  if (path.endsWith(".ts") || path.endsWith(".mts") || path.endsWith(".cts")) return "typescript";
  if (path.endsWith(".js") || path.endsWith(".mjs") || path.endsWith(".cjs")) return "javascript";
  if (path.endsWith(".json")) return "json";
  if (path.endsWith(".yml") || path.endsWith(".yaml")) return "yaml";
  if (path.endsWith(".css")) return "css";
  if (path.endsWith(".html")) return "html";
  if (path.endsWith(".sql")) return "sql";
  if (path.endsWith(".md")) return "markdown";
  if (path.endsWith(".prisma")) return "prisma";
  if (path === ".env.example" || path.endsWith(".env") || path.includes(".env.")) return "dotenv";
  return null;
}

function cacheKey(lang: Lang, text: string) {
  return `${lang}\0${text}`;
}

function notify() {
  for (const listener of listeners) listener();
}

async function getHighlighter() {
  if (highlighter) return highlighter;
  if (!loading) {
    loading = (async () => {
      const [{ createHighlighterCore }, { createJavaScriptRegexEngine }, light, dark] = await Promise.all([
        import("shiki/core"),
        import("shiki/engine/javascript"),
        import("shiki/themes/github-light-default.mjs"),
        import("shiki/themes/github-dark-default.mjs"),
      ]);
      highlighter = await createHighlighterCore({
        engine: createJavaScriptRegexEngine({ forgiving: true }),
        themes: [light.default, dark.default],
        langs: [],
      });
      return highlighter;
    })();
  }
  return loading;
}

async function ensureLang(core: HighlighterCore, lang: Lang) {
  if (loaded.has(lang)) return;
  await core.loadLanguage(LANGS[lang]);
  loaded.add(lang);
}

export function subscribeHighlight(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function tokensOf(path: string, text: string): Token[][] | null {
  const lang = languageOf(path);
  if (!lang) return null;
  return cache.get(cacheKey(lang, text)) ?? null;
}

export function requestHighlight(path: string, text: string) {
  const lang = languageOf(path);
  if (!lang) return;
  const key = cacheKey(lang, text);
  if (cache.has(key) || pending.has(key)) return;
  pending.add(key);
  void (async () => {
    try {
      const core = await getHighlighter();
      await ensureLang(core, lang);
      const lines = core.codeToTokensWithThemes(text, {
        lang,
        themes: { light: codeTheme.light, dark: codeTheme.dark },
      });
      cache.set(
        key,
        lines.map((line) =>
          line.map((token) => ({
            text: token.content,
            light: token.variants.light?.color,
            dark: token.variants.dark?.color,
            italic: Boolean((token.variants.light?.fontStyle ?? 0) & 1),
          })),
        ),
      );
    } catch {
      cache.set(key, []);
    } finally {
      pending.delete(key);
      notify();
    }
  })();
}
