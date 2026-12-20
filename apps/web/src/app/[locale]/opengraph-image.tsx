import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { brandColors } from "@/lib/brand-tokens";
import { siteConfig } from "@/lib/site-config";

export const alt = siteConfig.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type OgImageProps = {
  params: Promise<{ locale: string }>;
};

export default async function OgImage({ params }: OgImageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const tagline = t("siteTagline");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          backgroundColor: brandColors.light.canvas,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 96,
            fontWeight: 400,
            fontStyle: "italic",
            color: brandColors.light.foreground,
            letterSpacing: "-0.03em",
          }}
        >
          {siteConfig.name}
        </div>
        <div
          style={{
            marginTop: 16,
            width: 120,
            height: 2,
            backgroundColor: brandColors.light.brandPrimary,
          }}
        />
        <div
          style={{
            marginTop: 24,
            maxWidth: 900,
            fontSize: 30,
            lineHeight: 1.35,
            color: brandColors.light.foreground,
          }}
        >
          {tagline}
        </div>
        <div
          style={{
            marginTop: 48,
            fontSize: 18,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: brandColors.light.muted,
          }}
        >
          {tCommon("byErista")}
        </div>
      </div>
    ),
    { ...size },
  );
}