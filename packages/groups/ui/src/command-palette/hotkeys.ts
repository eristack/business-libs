import { useHotkey } from "@tanstack/react-hotkeys";
import {
  resolveCommandPaletteHotkeyConfig,
  type CommandPaletteHotkeyConfig,
} from "./command-palette-hotkey.js";
import type { useCommandPalette } from "./use-command-palette.js";

export type UseCommandPaletteHotkeyOptions = Partial<CommandPaletteHotkeyConfig>;

export type CommandPaletteHotkeyActions = Pick<
  ReturnType<typeof useCommandPalette>,
  "togglePalette" | "openPalette"
>;

/**
 * Registers a global shortcut (default Mod+K) that toggles the palette.
 * Import from `@eristack/ui/command-palette/hotkeys` so the core subpath stays hotkey-free.
 */
export function useCommandPaletteHotkey(
  actions: CommandPaletteHotkeyActions,
  options?: UseCommandPaletteHotkeyOptions,
): void {
  const resolved = resolveCommandPaletteHotkeyConfig(options);
  useHotkey(resolved.hotkey as Parameters<typeof useHotkey>[0], () => actions.togglePalette(), {
    enabled: resolved.enabled,
    ignoreInputs: resolved.ignoreInputs,
    preventDefault: true,
  });
}

export {
  DEFAULT_COMMAND_PALETTE_HOTKEY,
  resolveCommandPaletteHotkeyConfig,
  type CommandPaletteHotkeyConfig,
} from "./command-palette-hotkey.js";