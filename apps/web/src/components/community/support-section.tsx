import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/cn";
import {
  supportTierCta,
  supportTierIds,
} from "@/lib/community-content";

const FEATURE_KEYS = ["one", "two", "three", "four"] as const;

export async function CommunitySupportSection() {
  const t = await getTranslations("community.support");

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {supportTierIds.map((id) => {
        const { href, external } = supportTierCta(id);
        const highlighted = id === "enterprise";
        const featureKeys = FEATURE_KEYS.slice(0, id === "community" ? 3 : 4);

        return (
          <Card
            key={id}
            className={cn("flex flex-col", highlighted && "border-primary/35")}
          >
            <CardHeader className="flex-1">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {t(`tiers.${id}.name`)}
              </p>
              <CardTitle className="mt-2 font-mono text-2xl font-semibold">
                {t(`tiers.${id}.price`)}
              </CardTitle>
              <CardDescription className="mt-3 text-[15px] leading-relaxed">
                {t(`tiers.${id}.description`)}
              </CardDescription>
              <ul className="mt-6 space-y-2.5 text-sm text-foreground/85">
                {featureKeys.map((key) => (
                  <li key={key} className="flex gap-2.5">
                    <span
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                      aria-hidden
                    />
                    {t(`tiers.${id}.features.${key}`)}
                  </li>
                ))}
              </ul>
              <Button
                asChild
                className="mt-8 w-full"
                variant={highlighted ? "default" : "outline"}
              >
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {t(`tiers.${id}.cta`)}
                </a>
              </Button>
            </CardHeader>
          </Card>
        );
      })}
    </div>
  );
}