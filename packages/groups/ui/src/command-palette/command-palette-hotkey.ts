/** Default chord for opening the command palette (TanStack Hotkeys `Mod+` spelling). */
export const DEFAULT_COMMAND_PALETTE_HOTKEY = "Mod+K" as const;

export type CommandPaletteHotkeyConfig = {
  readonly hotkey: string;
  readonly enabled: boolean;
  /**
   * When `true`, the shortcut does not fire from focused text fields.
   * Default `false` so Mod+K still opens the palette while typing (IDE-style).
   */
  readonly ignoreInputs: boolean;
};

export function resolveCommandPaletteHotkeyConfig(
  overrides?: Partial<CommandPaletteHotkeyConfig>,
): CommandPaletteHotkeyConfig {
  return {
    hotkey: overrides?.hotkey ?? DEFAULT_COMMAND_PALETTE_HOTKEY,
    enabled: overrides?.enabled ?? true,
    ignoreInputs: overrides?.ignoreInputs ?? false,
  };
}