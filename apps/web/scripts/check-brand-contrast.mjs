/**
 * WCAG AA contrast for The Ledger light + dark surfaces (DESIGN.md §3).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tokensPath = path.join(root, "src/lib/brand-tokens.ts");

const MIN_BODY = 4.5;
const MIN_ACCENT = 3;

function luminance([r, g, b]) {
  const channel = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(hexA, hexB) {
  const parse = (hex) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const l1 = luminance(parse(hexA));
  const l2 = luminance(parse(hexB));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const src = fs.readFileSync(tokensPath, "utf8");

function fromLight(key) {
  const re = new RegExp(`light:\\s*\\{([^}]+)\\}`, "s");
  const inner = src.match(re)?.[1];
  if (!inner) throw new Error("Missing light block");
  const m = inner.match(new RegExp(`${key}:\\s*"(#[0-9a-fA-F]{6})"`));
  if (!m) throw new Error(`Missing light.${key}`);
  return m[1];
}

function fromDark(key) {
  const re = new RegExp(`dark:\\s*\\{([^}]+)\\}`, "s");
  const inner = src.match(re)?.[1];
  if (!inner) throw new Error("Missing dark block");
  const m = inner.match(new RegExp(`${key}:\\s*"(#[0-9a-fA-F]{6})"`));
  if (!m) throw new Error(`Missing dark.${key}`);
  return m[1];
}

const checks = [
  ["light ink on canvas", fromLight("foreground"), fromLight("canvas"), MIN_BODY],
  ["light muted on canvas", fromLight("muted"), fromLight("canvas"), MIN_BODY],
  [
    "light accent on canvas",
    fromLight("brandPrimary"),
    fromLight("canvas"),
    MIN_ACCENT,
  ],
  [
    "light accent on surface",
    fromLight("brandPrimary"),
    fromLight("surface"),
    MIN_ACCENT,
  ],
  [
    "light on-primary on action fill",
    fromLight("onPrimary"),
    fromLight("brandPrimaryAction"),
    MIN_BODY,
  ],
  ["dark ink on canvas", fromDark("foreground"), fromDark("canvas"), MIN_BODY],
  ["dark muted on canvas", fromDark("muted"), fromDark("canvas"), MIN_BODY],
  [
    "dark accent on canvas",
    fromDark("brandPrimary"),
    fromDark("canvas"),
    MIN_ACCENT,
  ],
  [
    "dark accent on surface",
    fromDark("brandPrimary"),
    fromDark("surface"),
    MIN_ACCENT,
  ],
  [
    "dark on-primary on action fill",
    fromDark("onPrimary"),
    fromDark("brandPrimaryAction"),
    MIN_BODY,
  ],
];

let failed = false;
for (const [label, fg, bg, min] of checks) {
  const ratio = contrast(fg, bg);
  if (ratio < min) {
    console.error(`✗ ${label}: ${ratio.toFixed(2)}:1 (need ${min})`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log("✓ brand contrast — light + dark marketing surfaces");