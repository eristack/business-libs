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
      className={cn("specimen docs-code-block overflow-hidden", className)}
    >
      {label ? (
        <figcaption className="specimen__caption px-5 pt-4">{label}</figcaption>
      ) : null}
      <div className="relative">
        <CodeBlockCopy code={source} />
        <div
          className="overflow-x-auto px-5 pb-5 text-[13.5px] leading-[1.7]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </figure>
  );
}