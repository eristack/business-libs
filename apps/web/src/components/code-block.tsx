import { codeToHtml } from "shiki";
import { CodeBlockCopy } from "@/components/code-block-copy";
import { codeTheme } from "@/lib/code-theme";
import { cn } from "@/lib/cn";

type CodeBlockProps = {
  code: string;
  lang?: string;
  label?: string;
  className?: string;
};

export async function CodeBlock({
  code,
  lang = "ts",
  label,
  className,
}: CodeBlockProps) {
  const source = code.trimEnd();
  const html = await codeToHtml(source, {
    lang,
    themes: {
      light: codeTheme.light,
      dark: codeTheme.dark,
    },
    defaultColor: false,
  });

  return (
    <figure
      className={cn(
        "marketing-code-block docs-code-block overflow-hidden rounded-xl border border-border bg-card shadow-sm",
        className,
      )}
    >
      {label ? (
        <div className="border-b border-border bg-surface-raised/80 px-4 py-2 font-mono text-xs text-muted-foreground">
          {label}
        </div>
      ) : null}
      <div className="relative">
        <CodeBlockCopy code={source} />
        <div
          className="marketing-code-block__inner overflow-x-auto p-4 text-[13.5px] leading-[1.7]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </figure>
  );
}