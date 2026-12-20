/** Single source for marketing brand colors — kept in sync with tokens.css + contrast CI. */
export const brandColors = {
  light: {
    canvas: "#f3f0e8",
    surface: "#eae6db",
    foreground: "#14130f",
    muted: "#5a574d",
    brandPrimary: "#b93511",
    brandPrimaryAction: "#c93a14",
    onPrimary: "#ffffff",
  },
  dark: {
    canvas: "#0e0e0c",
    surface: "#161614",
    foreground: "#edeae0",
    muted: "#a39f93",
    brandPrimary: "#ff7a4d",
    brandPrimaryAction: "#ff6a3d",
    onPrimary: "#14130f",
  },
} as const;