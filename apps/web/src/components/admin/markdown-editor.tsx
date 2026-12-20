"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Info,
  Italic,
  Lightbulb,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  SquareCode,
  Strikethrough,
  Superscript,
  Table,
  TriangleAlert,
} from "lucide-react";
import { previewMarkdownAction } from "@/app/admin/actions";
import {
  calloutBlock,
  codeFence,
  continueListOnEnter,
  headingPrefix,
  imageMarkdown,
  insertAt,
  insertBlock,
  lineCount,
  linkMarkdown,
  prefixLines,
  tableTemplate,
  toggleWrap,
  wordCount,
  type Selection,
} from "@/lib/admin/editor-ops";
import { extractHeadings, readingMinutes } from "@/lib/blog/reading";

export type EditorViewMode = "write" | "split" | "preview";

const VIEW_KEY = "admin-editor-view";

function getSelection(textarea: HTMLTextAreaElement): Selection {
  return { start: textarea.selectionStart, end: textarea.selectionEnd };
}

function applySelection(textarea: HTMLTextAreaElement, sel: Selection) {
  textarea.focus();
  textarea.setSelectionRange(sel.start, sel.end);
}

export function MarkdownEditor({
  value,
  onChange,
  viewMode,
  onViewModeChange,
}: {
  value: string;
  onChange: (v: string) => void;
  viewMode: EditorViewMode;
  onViewModeChange: (m: EditorViewMode) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewError, setPreviewError] = useState<string>();
  const abortRef = useRef(0);

  useEffect(() => {
    const saved = localStorage.getItem(VIEW_KEY);
    if (saved === "write" || saved === "split" || saved === "preview") {
      onViewModeChange(saved);
    }
  }, [onViewModeChange]);

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, viewMode);
  }, [viewMode]);

  useEffect(() => {
    const id = ++abortRef.current;
    const t = window.setTimeout(async () => {
      const result = await previewMarkdownAction(value);
      if (id !== abortRef.current) return;
      if (result.error) {
        setPreviewError(result.error);
        setPreviewHtml("");
        return;
      }
      setPreviewError(undefined);
      setPreviewHtml(result.html ?? "");
    }, 400);
    return () => window.clearTimeout(t);
  }, [value]);

  const mutate = useCallback(
    (fn: (text: string, sel: Selection) => { text: string; selection: Selection }) => {
      const el = ref.current;
      if (!el) return;
      const sel = getSelection(el);
      const next = fn(value, sel);
      onChange(next.text);
      requestAnimationFrame(() => applySelection(el, next.selection));
    },
    [onChange, value],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key === "b") {
      e.preventDefault();
      mutate((t, s) => toggleWrap(t, s, "**", "**"));
    } else if (mod && e.key === "i") {
      e.preventDefault();
      mutate((t, s) => toggleWrap(t, s, "*", "*"));
    } else if (mod && e.key === "k") {
      e.preventDefault();
      mutate((t, s) => {
        const url = "https://";
        const selText = t.slice(s.start, s.end) || "link";
        return insertAt(t, s.start, linkMarkdown(selText, url), linkMarkdown(selText, url).length);
      });
    } else if (mod && e.key === "e") {
      e.preventDefault();
      mutate((t, s) => toggleWrap(t, s, "`", "`"));
    } else if (e.key === "Enter" && !mod) {
      const el = ref.current;
      if (!el) return;
      const cont = continueListOnEnter(value, el.selectionStart);
      if (cont) {
        e.preventDefault();
        onChange(cont.text);
        requestAnimationFrame(() => applySelection(el, cont.selection));
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      mutate((t, s) =>
        prefixLines(t, s, e.shiftKey ? "" : "  ", "  "),
      );
    }
  };

  const headings = extractHeadings(value);
  const words = wordCount(value);
  const lines = lineCount(value);
  const mins = readingMinutes(value);

  const scrollSync = (source: "editor" | "preview") => {
    const ta = ref.current;
    const prev = previewRef.current;
    if (!ta || !prev || viewMode !== "split") return;
    if (source === "editor") {
      const r = ta.scrollTop / (ta.scrollHeight - ta.clientHeight || 1);
      prev.scrollTop = r * (prev.scrollHeight - prev.clientHeight);
    } else {
      const r = prev.scrollTop / (prev.scrollHeight - prev.clientHeight || 1);
      ta.scrollTop = r * (ta.scrollHeight - ta.clientHeight);
    }
  };

  return (
    <div className="flex flex-col gap-2 motion-reduce:transition-none">
      <EditorToolbar
        onH2={() => mutate((t, s) => insertBlock(t, s, headingPrefix(2) + "Heading"))}
        onH3={() => mutate((t, s) => insertBlock(t, s, headingPrefix(3) + "Heading"))}
        onBold={() => mutate((t, s) => toggleWrap(t, s, "**", "**"))}
        onItalic={() => mutate((t, s) => toggleWrap(t, s, "*", "*"))}
        onStrike={() => mutate((t, s) => toggleWrap(t, s, "~~", "~~"))}
        onCode={() => mutate((t, s) => toggleWrap(t, s, "`", "`"))}
        onCodeBlock={(lang) => mutate((t, s) => insertBlock(t, s, codeFence(lang)))}
        onLink={() =>
          mutate((t, s) => {
            const label = t.slice(s.start, s.end) || "text";
            return insertAt(t, s.start, linkMarkdown(label, "https://"), linkMarkdown(label, "https://").length);
          })
        }
        onImage={() =>
          mutate((t, s) => insertAt(t, s.start, imageMarkdown("alt", "https://"), imageMarkdown("alt", "https://").length))
        }
        onQuote={() => mutate((t, s) => prefixLines(t, s, "> "))}
        onUl={() => mutate((t, s) => prefixLines(t, s, "- "))}
        onOl={() => mutate((t, s) => prefixLines(t, s, "1. "))}
        onTask={() => mutate((t, s) => prefixLines(t, s, "- [ ] "))}
        onTable={() => mutate((t, s) => insertBlock(t, s, tableTemplate()))}
        onCallout={(v) => mutate((t, s) => insertBlock(t, s, calloutBlock(v)))}
        onHr={() => mutate((t, s) => insertBlock(t, s, "---"))}
        onFootnote={() => mutate((t, s) => insertAt(t, s.start, "[^1]", 4))}
        viewMode={viewMode}
        onViewModeChange={onViewModeChange}
      />
      <div
        className={`grid gap-0 overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--specimen-bg)] ${
          viewMode === "split" ? "lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {viewMode !== "preview" ? (
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onScroll={() => scrollSync("editor")}
            onPaste={(e) => {
              const text = e.clipboardData.getData("text");
              if (/^https?:\/\/.+\.(png|jpe?g|gif|webp)(\?|$)/i.test(text.trim())) {
                e.preventDefault();
                const el = ref.current;
                if (!el) return;
                const sel = getSelection(el);
                const img = imageMarkdown("", text.trim());
                const next = insertAt(value, sel.start, img, img.length);
                onChange(next.text);
              }
            }}
            spellCheck
            className="min-h-[22rem] max-h-[32rem] w-full resize-y border-0 bg-transparent px-4 py-3 font-mono text-sm leading-relaxed text-[var(--specimen-fg)] [tab-size:2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--brand-primary)]"
            aria-label="Markdown body"
          />
        ) : null}
        {viewMode !== "write" ? (
          <div
            ref={previewRef}
            onScroll={() => scrollSync("preview")}
            className="min-h-[22rem] max-h-[32rem] overflow-auto border-[var(--border)] bg-[var(--surface-raised)] p-4 lg:border-l"
          >
            {previewError ? (
              <p className="text-sm text-red-400" role="alert">
                {previewError}
              </p>
            ) : previewHtml ? (
              <div
                className="prose-docs text-[var(--foreground)]"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            ) : (
              <p className="text-sm text-[var(--muted)]">Nothing to preview yet.</p>
            )}
          </div>
        ) : null}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span>
          {lines} lines · {words} words · ~{mins} min read
        </span>
        {headings.length > 0 ? (
          <OutlineChips headings={headings} textareaRef={ref} value={value} />
        ) : null}
      </footer>
    </div>
  );
}

function OutlineChips({
  headings,
  textareaRef,
  value,
}: {
  headings: ReturnType<typeof extractHeadings>;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
}) {
  return (
    <ul className="flex max-w-full flex-wrap gap-1">
      {headings.map((h) => (
        <li key={h.id}>
          <button
            type="button"
            className="rounded border border-[var(--border)] px-1.5 py-0.5 text-[10px] hover:bg-[var(--surface-raised)]"
            onClick={() => {
              const idx = value.indexOf(h.text);
              const el = textareaRef.current;
              if (el && idx >= 0) {
                el.focus();
                el.setSelectionRange(idx, idx + h.text.length);
                el.scrollTop = (idx / value.length) * el.scrollHeight;
              }
            }}
          >
            {h.depth === 3 ? "› " : ""}
            {h.text}
          </button>
        </li>
      ))}
    </ul>
  );
}

function EditorToolbar({
  onH2,
  onH3,
  onBold,
  onItalic,
  onStrike,
  onCode,
  onCodeBlock,
  onLink,
  onImage,
  onQuote,
  onUl,
  onOl,
  onTask,
  onTable,
  onCallout,
  onHr,
  onFootnote,
  viewMode,
  onViewModeChange,
}: {
  onH2: () => void;
  onH3: () => void;
  onBold: () => void;
  onItalic: () => void;
  onStrike: () => void;
  onCode: () => void;
  onCodeBlock: (lang: string) => void;
  onLink: () => void;
  onImage: () => void;
  onQuote: () => void;
  onUl: () => void;
  onOl: () => void;
  onTask: () => void;
  onTable: () => void;
  onCallout: (v: "note" | "tip" | "warn") => void;
  onHr: () => void;
  onFootnote: () => void;
  viewMode: EditorViewMode;
  onViewModeChange: (m: EditorViewMode) => void;
}) {
  const btn =
    "rounded p-1.5 text-[var(--muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--brand-primary)]";
  return (
    <div className="flex flex-wrap items-center gap-0.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] p-1">
      <div className="flex items-center gap-0.5">
        <IconBtn tip="Heading 2" onClick={onH2} className={btn}>
          <Heading2 className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Heading 3" onClick={onH3} className={btn}>
          <Heading3 className="size-4" aria-hidden />
        </IconBtn>
      </div>
      <ToolbarDivider />
      <div className="flex items-center gap-0.5">
        <IconBtn tip="Bold (⌘B)" onClick={onBold} className={btn}>
          <Bold className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Italic (⌘I)" onClick={onItalic} className={btn}>
          <Italic className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Strikethrough" onClick={onStrike} className={btn}>
          <Strikethrough className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Inline code (⌘E)" onClick={onCode} className={btn}>
          <Code className="size-4" aria-hidden />
        </IconBtn>
        <label className="sr-only" htmlFor="code-lang">
          Code block language
        </label>
        <select
          id="code-lang"
          className="max-w-[4.5rem] rounded border border-[var(--border)] bg-transparent px-1 py-1.5 text-xs"
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) onCodeBlock(e.target.value);
            e.target.value = "";
          }}
        >
          <option value="">Lang</option>
          {["ts", "tsx", "js", "json", "bash", "sql", "md", "diff", "text"].map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <IconBtn tip="Code block" onClick={() => onCodeBlock("text")} className={btn}>
          <SquareCode className="size-4" aria-hidden />
        </IconBtn>
      </div>
      <ToolbarDivider />
      <div className="flex items-center gap-0.5">
        <IconBtn tip="Link (⌘K)" onClick={onLink} className={btn}>
          <Link className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Image" onClick={onImage} className={btn}>
          <ImageIcon className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Blockquote" onClick={onQuote} className={btn}>
          <Quote className="size-4" aria-hidden />
        </IconBtn>
      </div>
      <ToolbarDivider />
      <div className="flex items-center gap-0.5">
        <IconBtn tip="Bullet list" onClick={onUl} className={btn}>
          <List className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Numbered list" onClick={onOl} className={btn}>
          <ListOrdered className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Task list" onClick={onTask} className={btn}>
          <ListChecks className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Table 3×3" onClick={onTable} className={btn}>
          <Table className="size-4" aria-hidden />
        </IconBtn>
      </div>
      <ToolbarDivider />
      <div className="flex items-center gap-0.5">
        <IconBtn tip="Note callout" onClick={() => onCallout("note")} className={btn}>
          <Info className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Tip callout" onClick={() => onCallout("tip")} className={btn}>
          <Lightbulb className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Warning callout" onClick={() => onCallout("warn")} className={btn}>
          <TriangleAlert className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Horizontal rule" onClick={onHr} className={btn}>
          <Minus className="size-4" aria-hidden />
        </IconBtn>
        <IconBtn tip="Footnote" onClick={onFootnote} className={btn}>
          <Superscript className="size-4" aria-hidden />
        </IconBtn>
      </div>
      <div
        className="ml-auto flex shrink-0 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] p-0.5"
        role="group"
        aria-label="Editor view mode"
      >
        {(["write", "split", "preview"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onViewModeChange(m)}
            className={`rounded px-2.5 py-1 text-xs capitalize focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--brand-primary)] ${
              viewMode === m
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {m}
          </button>
        ))}
      </div>
    </div>
  );
}

function ToolbarDivider() {
  return <span className="mx-0.5 h-6 w-px shrink-0 bg-[var(--border)]" aria-hidden />;
}

function IconBtn({
  tip,
  onClick,
  className,
  children,
}: {
  tip: string;
  onClick: () => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <button type="button" title={tip} aria-label={tip} onClick={onClick} className={className}>
      {children}
    </button>
  );
}