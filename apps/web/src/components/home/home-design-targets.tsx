import { getTranslations } from "next-intl/server";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container } from "@/components/ui/container";

const TARGET_KEYS = [
  "cheap",
  "predictable",
  "reliable",
  "boundaries",
] as const;

export async function HomeDesignTargets() {
  const t = await getTranslations("home.targets");

  return (
    <section className="border-b border-border py-12 sm:py-16">
      <Container>
        <ul className="grid gap-4 sm:grid-cols-2 lg:gap-6">
          {TARGET_KEYS.map((key) => (
            <li key={key}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="text-base sm:text-lg">
                    {t(`${key}.title`)}
                  </CardTitle>
                  <CardDescription className="text-[15px] leading-relaxed">
                    {t(`${key}.description`)}
                  </CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}