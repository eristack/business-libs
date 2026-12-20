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
  const colors = brandColors.dark;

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
          backgroundColor: colors.canvas,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 88,
            fontWeight: 600,
            color: colors.foreground,
            letterSpacing: "-0.03em",
          }}
        >
          {siteConfig.name}
        </div>
        <div
          style={{
            marginTop: 20,
            width: 80,
            height: 6,
            borderRadius: 999,
            backgroundColor: colors.brandPrimaryAction,
          }}
        />
        <div
          style={{
            marginTop: 28,
            maxWidth: 900,
            fontSize: 28,
            lineHeight: 1.35,
            color: colors.muted,
          }}
        >
          {tagline}
        </div>
        <div
          style={{
            marginTop: 48,
            fontSize: 18,
            color: colors.muted,
          }}
        >
          {tCommon("byErista")}
        </div>
      </div>
    ),
    { ...size },
  );
}