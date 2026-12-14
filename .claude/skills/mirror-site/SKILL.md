---
name: mirror-site
description: Mirror a target website into this Next.js template — recon, design tokens, section-by-section rebuild, visual verification. Use when the user gives a URL to recreate or mirror.
---

# mirror-site

Read `AGENTS.md` at the repo root and execute its five phases for the
URL the user provided: recon (desktop + 375px screenshots, section map),
design tokens into `src/tokens/design-tokens.json` (`npm run check:tokens`
must pass), rebuild section by section from tokens only, visual
verification against the recon shots, then swap in the user's own content.

Copyright guardrail from `AGENTS.md` always applies: mirror layout and
tokens, never the target's text, photos, logos or brand assets.
