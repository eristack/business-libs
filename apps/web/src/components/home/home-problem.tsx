import { getTranslations } from "next-intl/server";
import { CodeBlock } from "@/components/code-block";
import { Container } from "@/components/ui/container";

const COMMON_CODE = `const total = 0.1 + 0.2; // 0.30000000000000004`;

const ERISTACK_CODE = `const total = Money.sum([
  Money.of("0.10", "USD"),
  Money.of("0.20", "USD"),
]);

total.toString(); // "0.3 USD"`;

export async function HomeProblem() {
  const t = await getTranslations("home.problem");

  return (
    <section className="border-b border-border py-12 sm:py-16">
      <Container>
        <h2 className="max-w-2xl text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t("title")}
        </h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {t("body")}
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <CodeBlock code={COMMON_CODE} lang="ts" label={t("commonLabel")} />
          <CodeBlock code={ERISTACK_CODE} lang="ts" label={t("eristackLabel")} />
        </div>
      </Container>
    </section>
  );
}