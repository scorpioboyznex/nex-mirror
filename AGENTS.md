# nex-mirror — agent workflow (canonical)

This file is the single source of truth for every AI coding agent
(Claude Code, Cursor, Codex, OpenCode). Platform files only point here —
never duplicate this workflow into them.

Goal: mirror a target website's **structure, layout and design tokens**
into this Next.js template, then replace the content with the user's own.

## Copyright guardrail (non-negotiable)

Mirror the *layout system*, not the *assets*. Never copy the target's
text, photos, logos, illustrations or brand marks into the result.
Placeholder copy first; the user supplies their own words and images.
If the user asks to lift copyrighted assets verbatim, refuse that part
and offer original replacements in the same slots.

## Phase 1 — Recon

1. Open the target URL. Screenshot full page at desktop (1440px) and
   mobile (375px). Save under `.mirror/recon/`.
2. List the sections top to bottom (nav, hero, features, pricing, FAQ,
   footer, …) with one line each: purpose, layout pattern, background.
3. Note interactions: sticky nav, carousels, accordions, hover states,
   scroll animations. Note what is essential vs decorative.

## Phase 2 — Design tokens

1. Extract into `src/tokens/design-tokens.json`: colors (bg, surface,
   text, muted, accent), fonts (display/body), radius, section spacing.
2. Mirror the values into the CSS variables in `app/globals.css`.
3. Run `npm run check:tokens` — it must pass before building sections.
   Rebranding later = editing this one file.

## Phase 3 — Rebuild, section by section

1. One component per section under `app/` (or `src/sections/`).
2. Style **only** from the token variables — no hard-coded colors or
   fonts copied ad hoc from the target.
3. Placeholder copy that matches the target's *length and rhythm*, not
   its words. Grey-box placeholders where images belong.
4. Mobile first: every section must hold at 375px with no horizontal
   overflow before you move on.

## Phase 4 — Visual verification

1. `npm run build` must stay green after every section.
2. Screenshot the mirror at the same two widths, save under
   `.mirror/verify/`, and compare against the recon shots side by side:
   spacing, hierarchy, alignment, type scale.
3. `npm run shots -- .mirror/recon/desktop.png .mirror/verify/desktop.png`
   prints a pixel similarity score and exits non-zero below the
   threshold (default 90%). Shoot per section too, so a weak section
   cannot hide inside a good full-page score.
4. Fix the biggest delta first; re-shoot and re-score. The loop ends
   when every section passes the threshold — or you report honestly
   which sections do not and why.

## Phase 5 — Client rebrand mode

The production mode: the mirrored structure becomes a client website.
Swap the token file to the client's brand (colors, fonts, radius),
replace every placeholder with the client's copy and photos, and keep
the layout system untouched. One token file in, a branded site out.

## Phase 6 — Make it theirs

1. Swap placeholder copy/images for the user's own content and brand.
2. Update metadata (title, description, OG) in `app/layout.tsx`.
3. Final check: build green, 375px clean, no target assets remaining
   (`grep` for the target's domain and brand name — zero hits).
