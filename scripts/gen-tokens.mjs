#!/usr/bin/env node
// Generate app/tokens.generated.css from src/tokens/design-tokens.json.
// design-tokens.json is the single source of truth — never hand-edit the
// generated CSS, and never mirror token values into globals.css manually.
// Runs automatically via predev/prebuild; run manually with:
//   npm run tokens:gen
import { readFileSync, writeFileSync } from "node:fs";

const src = new URL("../src/tokens/design-tokens.json", import.meta.url);
const dest = new URL("../app/tokens.generated.css", import.meta.url);
const t = JSON.parse(readFileSync(src, "utf8"));

const vars = [
  ["--mirror-bg", t.color?.bg],
  ["--mirror-surface", t.color?.surface],
  ["--mirror-text", t.color?.text],
  ["--mirror-muted", t.color?.muted],
  ["--mirror-accent", t.color?.accent],
  ["--mirror-accent2", t.color?.accent2],
  ["--mirror-font-display", t.font?.display],
  ["--mirror-font-body", t.font?.body],
  ["--mirror-radius-card", t.radius?.card],
  ["--mirror-radius-pill", t.radius?.pill],
  ["--mirror-section", t.spacing?.section],
  ["--mirror-gutter", t.spacing?.gutter],
].filter(([, v]) => v !== undefined && v !== null && v !== "");

const css =
  "/* GENERATED from src/tokens/design-tokens.json by scripts/gen-tokens.mjs.\n" +
  "   Do not edit by hand — edit the token file, then npm run tokens:gen. */\n" +
  ":root {\n" +
  vars.map(([k, v]) => `  ${k}: ${v};`).join("\n") +
  "\n}\n";

writeFileSync(dest, css);
console.log(`tokens: ${vars.length} CSS variables -> app/tokens.generated.css`);
