<div align="center">

<img src="docs/banner.png" alt="nex-mirror — mirror any website into a clean Next.js app with your AI coding agent, visual diff loop, design tokens, neon blue cyberpunk banner" width="100%">

# 🪞 nex-mirror

### Mirror Any Website Into Next.js — With a Visual Diff Loop That Proves It Matches

**Give your AI coding agent a URL. It recons the site, extracts the design
tokens, rebuilds it section by section — then scores its own work against
the original and iterates until it passes.**

Claude Code · Cursor · Codex · Next.js · TypeScript · Tailwind

[![Free](https://img.shields.io/badge/Free-Open_Source-00d4ff?style=for-the-badge)](#-quick-start)
[![CI](https://github.com/scorpioboyznex/nex-mirror/actions/workflows/ci.yml/badge.svg)](https://github.com/scorpioboyznex/nex-mirror/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-ff2ea6?style=for-the-badge)](LICENSE)
[![Visual Diff](https://img.shields.io/badge/Visual_Diff-Scored_Loop-0891b2?style=for-the-badge)](#-the-visual-diff-loop)
[![Design Tokens](https://img.shields.io/badge/Design_Tokens-One_File-0e7490?style=for-the-badge)](#-design-tokens)
[![Multi-Agent](https://img.shields.io/badge/Claude_Code-Cursor_Codex-155e75?style=for-the-badge)](#-one-workflow-every-agent)

**One command to start. Proof, not promises, that the mirror matches.**

```bash
npx degit scorpioboyznex/nex-mirror my-site && cd my-site && npm install
```

Then tell your agent: *"Mirror https://example.com following AGENTS.md"*

<img src="docs/demo.gif" alt="nex-mirror demo: recon, design tokens, section rebuild, visual diff verification loop" width="640">

</div>

---

## 🤔 Why nex-mirror?

Every "clone a website with AI" template stops at *"looks close enough,
trust me."* nex-mirror is built around the part they skip: **proof**.

- 📸 **Built-in recon capture** — `npm run recon -- <url>` shoots the
  target at 1440px + 375px (full-page with optional Playwright,
  viewport-only Chromium fallback, honest error when the network
  refuses — never a fabricated shot).
- 🔁 **Visual diff loop** — target vs mirror screenshots scored pixel by
  pixel, overall, content-only and per section. A mostly-blank page
  cannot inflate the score: content-only similarity exposes it. Below
  threshold? The agent fixes the biggest delta and re-shoots. The loop
  ends at a number, not a vibe.
- 🎨 **Design token extraction** — colors, fonts, spacing and radius land
  in one `design-tokens.json`, validated for WCAG AA contrast. Rebrand =
  edit one file.
- 🏢 **Client rebrand mode** — mirror the layout system, swap tokens +
  copy + photos, ship a client site in hours. This is the production
  engine behind Scorpio Boyz Nex client work.
- 🤖 **One workflow, every agent** — a single canonical `AGENTS.md`;
  Claude Code, Cursor and Codex files are thin pointers, never copies
  that drift apart.

nex-mirror is a **website cloner template**, **AI website builder
workflow** and **design token extractor** for **Claude Code**, **Cursor**
and **Codex**: turn any **landing page** into a clean **Next.js** +
**TypeScript** + **Tailwind** codebase, verify it with a **visual
regression score**, then **rebrand** it for your client.

## 🔁 The visual diff loop

```bash
npm run recon -- https://example.com          # target shots -> .mirror/recon/
npm run recon -- http://localhost:3000 --out .mirror/verify
npm run shots -- .mirror/recon/desktop.png .mirror/verify/desktop.png \
  --section hero:0:900 --section footer:3000:end
# similarity: 93.41% over 3188px height (threshold 90%)
# content-only similarity: 91.02% (content pixels 42.0% of frame)
# section hero: 95.10% overall, 93.44% content (900px) PASS
# PASS: mirror is within threshold.
```

Zero-dependency PNG decoder + pixel score, exit code 2 below threshold —
so agents (and CI) can gate on it. Per-section ranges (`--section` or a
`sections.json` config) mean a weak hero cannot hide inside a good
full-page average, and the content-only score means a mostly-blank page
cannot inflate its way to PASS.

## 🎨 Design tokens

`src/tokens/design-tokens.json` is filled during recon, before any section
is built. `npm run check:tokens` validates shape, hex colors, lengths and
text/background contrast (WCAG AA ≥ 4.5:1). CSS variables are generated
from the token file automatically (`predev`/`prebuild` →
`app/tokens.generated.css`) — no hand-mirrored values to drift. Every
section styles from these tokens only — which is why client rebrand mode
is a file swap, not a rewrite.

## 🚀 Quick start

```bash
npx degit scorpioboyznex/nex-mirror my-site
cd my-site && npm install && npm run dev
```

Open the folder in Claude Code (`/mirror-site <url>`), Cursor, or Codex
and point it at the target URL. The agent follows `AGENTS.md`:
recon → tokens → rebuild → visual diff loop → rebrand.

## 🛡️ Guardrails

Mirror the **layout system**, not the assets. nex-mirror instructs agents
to never copy the target's text, photos, logos or brand marks — placeholder
copy first, your content in the same slots. No bypassing logins, paywalls
or CAPTCHAs; respect the target site's terms. How you use the mirror is
your responsibility.

## ❓ FAQ

**Is this a fork of ai-website-cloner-template?**
No. nex-mirror was inspired by
[JCodesMore/ai-website-cloner-template](https://github.com/JCodesMore/ai-website-cloner-template)
(MIT) and rewritten clean-room by Scorpio Boyz Nex around a different
core: the scored visual diff loop, token-first rebuild and client rebrand
mode. Credit where it's due — that project proved the category.

**Which agents work?** Claude Code, Cursor, Codex, OpenCode — anything
that reads `AGENTS.md`.

**Does it copy the site's code?** No. The agent observes screenshots and
structure, then writes fresh Next.js components from design tokens.

## 🦂 Sister tools

Built by [Scorpio Boyz Nex](https://github.com/scorpioboyznex) —
[MetaClean](https://github.com/scorpioboyznex/metaclean) (free metadata
remover), [freellmwatch](https://github.com/scorpioboyznex/freellmwatch)
(free LLM key health), [model-reclaim](https://github.com/scorpioboyznex/model-reclaim)
(duplicate local AI models), [clone-guard](https://github.com/scorpioboyznex/clone-guard)
(scan repos before your agent opens them).

## License

MIT © Scorpio Boyz Nex — *Silent. Loyal. Next.*

⭐ Star the repo if the visual diff loop saved you a "looks close enough."
