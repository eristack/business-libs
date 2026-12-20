import { notFound } from "next/navigation";
import {
  allMdStaticParams,
  docSlugFromPathSegments,
  getDoc,
  isDocPackageSlug,
  rawDocMarkdown,
} from "@/lib/docs";

type RouteParams = { package: string; slug: string[] };

type RouteContext = { params: Promise<RouteParams> };

export function generateStaticParams() {
  return allMdStaticParams();
}

export async function GET(_request: Request, context: RouteContext) {
  const { package: packageSlug, slug: slugSegments } = await context.params;
  if (!isDocPackageSlug(packageSlug)) notFound();

  const docSlug = docSlugFromPathSegments(slugSegments);
  const doc = getDoc(packageSlug, docSlug);
  if (!doc) notFound();

  const body = rawDocMarkdown(doc);

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
}