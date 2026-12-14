#!/usr/bin/env node
// Validate src/tokens/design-tokens.json before building sections from it.
import { readFileSync } from "node:fs";

const path = new URL("../src/tokens/design-tokens.json", import.meta.url);
const tokens = JSON.parse(readFileSync(path, "utf8"));
const errors = [];

const hex = /^#[0-9a-fA-F]{6}$/;
for (const key of ["bg", "surface", "text", "muted", "accent"]) {
  if (!hex.test(tokens.color?.[key] ?? "")) errors.push(`color.${key} must be a #rrggbb hex`);
}
for (const key of ["display", "body"]) {
  if (!tokens.font?.[key]) errors.push(`font.${key} is missing`);
}
for (const [group, key] of [["radius", "card"], ["spacing", "section"]]) {
  if (!/^\d+(\.\d+)?(px|rem)$/.test(tokens[group]?.[key] ?? ""))
    errors.push(`${group}.${key} must be a px/rem length`);
}

// WCAG contrast for body text on background.
function luminance(h) {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
if (!errors.length) {
  const [l1, l2] = [luminance(tokens.color.text), luminance(tokens.color.bg)].sort((a, b) => b - a);
  const ratio = (l1 + 0.05) / (l2 + 0.05);
  if (ratio < 4.5) errors.push(`text/bg contrast ${ratio.toFixed(2)}:1 is below WCAG AA 4.5:1`);
  else console.log(`contrast text/bg: ${ratio.toFixed(2)}:1 (WCAG AA ok)`);
}

if (errors.length) {
  console.error("design-tokens.json FAILED:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("design-tokens.json OK");
