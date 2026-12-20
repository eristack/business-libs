import { describe, expect, it } from "vitest";
import {
  DEFAULT_COMMAND_PALETTE_HOTKEY,
  resolveCommandPaletteHotkeyConfig,
} from "../../src/command-palette/command-palette-hotkey.js";

describe("command-palette hotkey config", () => {
  it("defaults to Mod+K with palette-friendly ignoreInputs", () => {
    expect(resolveCommandPaletteHotkeyConfig()).toEqual({
      hotkey: DEFAULT_COMMAND_PALETTE_HOTKEY,
      enabled: true,
      ignoreInputs: false,
    });
  });

  it("merges overrides", () => {
    expect(
      resolveCommandPaletteHotkeyConfig({
        hotkey: "Mod+Shift+P",
        enabled: false,
        ignoreInputs: true,
      }),
    ).toEqual({
      hotkey: "Mod+Shift+P",
      enabled: false,
      ignoreInputs: true,
    });
  });
});