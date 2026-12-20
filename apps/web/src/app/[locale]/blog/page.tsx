import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { getBlogStore } from "@/lib/blog";
import { localizedMetadata } from "@/lib/seo";

type BlogIndexPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: BlogIndexPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "blog" });
  return localizedMetadata({
    locale,
    path: "blog",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function BlogIndexPage({ params }: BlogIndexPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("blog");
  const store = getBlogStore();
  const posts = await store.list(locale);

  return (
    <Container className="max-w-3xl py-16 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">{t("subtitle")}</p>

      {posts.length === 0 ? (
        <p className="mt-12 text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="mt-12 space-y-6">
          {posts.map((post) => (
            <li key={`${post.locale}-${post.slug}`}>
              <Card>
                <CardHeader>
                  <time
                    dateTime={post.date}
                    className="text-xs font-medium text-muted-foreground"
                  >
                    {formatDate(post.date, locale)}
                  </time>
                  <CardTitle className="mt-2">
                    <Link href={post.href} className="hover:text-primary">
                      {post.title}
                    </Link>
                  </CardTitle>
                  <CardDescription>{post.description}</CardDescription>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {post.fallback ? (
                      <Badge variant="secondary">{t("englishOnly")}</Badge>
                    ) : null}
                    {post.tags.map((tag) => (
                      <Badge key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardHeader>
                <CardFooter>
                  <Link
                    href={post.href}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {t("readMore")} →
                  </Link>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}

function formatDate(value: string, locale: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}