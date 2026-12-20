/** Single source for marketing brand colors — kept in sync with tokens.css + contrast CI. */
export const brandColors = {
  light: {
    canvas: "#ffffff",
    surface: "#f6f6f4",
    foreground: "#0e0e12",
    muted: "#5b5b66",
    brandPrimary: "#2646d6",
    brandPrimaryAction: "#2d55e8",
    onPrimary: "#ffffff",
  },
  dark: {
    canvas: "#0b0b0d",
    surface: "#131316",
    foreground: "#f5f3ec",
    muted: "#a3a3ad",
    brandPrimary: "#7fa0ff",
    brandPrimaryAction: "#3b63f0",
    onPrimary: "#ffffff",
  },
} as const;