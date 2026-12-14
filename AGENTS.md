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

1. Capture the target with the built-in recon tool:
   `npm run recon -- <url>` shoots desktop (1440px) and mobile (375px)
   into `.mirror/recon/` with a `recon.json` manifest. With Playwright
   installed (`npm i -D playwright && npx playwright install chromium`)
   shots are true full-page; without it they are viewport-only and the
   manifest says so. If recon fails (proxy/network refusal), read its
   error — capture from a machine with direct access or screenshot
   manually to the same paths. Never score against a broken render.
2. List the sections top to bottom (nav, hero, features, pricing, FAQ,
   footer, …) with one line each: purpose, layout pattern, background.
3. Note interactions: sticky nav, carousels, accordions, hover states,
   scroll animations. Note what is essential vs decorative. For every
   carousel/marquee/autoplay/scroll animation record: type, direction,
   speed/duration, pause behavior, and whether it carries content or is
   decoration — see "Carousels and animation" below.

## Phase 2 — Design tokens

1. Extract into `src/tokens/design-tokens.json`: colors (bg, surface,
   text, muted, accent), fonts (display/body), radius, section spacing.
2. Do NOT copy values into CSS by hand. `app/tokens.generated.css` is
   generated from the token file (`npm run tokens:gen`, automatic on
   predev/prebuild) and imported by `app/globals.css`.
3. Run `npm run check:tokens` — it must pass before building sections.
   Rebranding later = editing this one file, then regenerating.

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
2. Screenshot the mirror at the same two widths with the same tool
   (`npm run recon -- http://localhost:3000 --out .mirror/verify`) and
   compare against the recon shots side by side: spacing, hierarchy,
   alignment, type scale.
3. `npm run shots -- .mirror/recon/desktop.png .mirror/verify/desktop.png`
   prints overall + content-only similarity and exits non-zero below
   the threshold (default 90%). Always pass per-section ranges so a
   weak section cannot hide inside a good full-page score:
   `--section hero:0:900 --section footer:3000:end`, or a
   `sections.json` config (`[{"name":"hero","y0":0,"y1":900}]`).
   If it warns the score is inflated by blank background, trust the
   content-only score — a mostly-empty page is not a match.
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

## Carousels and animation

Recon must inventory motion, not just layout. For each carousel,
marquee, autoplay hero, parallax or scroll-reveal on the target, note
in the section list: mechanism (scroll-snap / transform loop / fade),
direction, duration and easing feel, autoplay + pause-on-hover/touch,
and whether slides carry unique content.

Mirroring rules:

- Rebuild the *behavior*, not the assets: same slide count rhythm and
  timing feel, placeholder slides in the same slots.
- Prefer CSS scroll-snap + transform/opacity animation; one motion
  idea per section, no bounce/elastic easing unless the target has it.
- Autoplay must pause on hover, focus and touch, and stop entirely
  under `prefers-reduced-motion` — the static state must still show
  the first slide fully, never a half-scrolled frame.
- Marquees loop seamlessly (duplicate the track, translate -50%) and
  freeze under reduced motion.
- Verification: screenshot animated sections at a settled mid-frame
  (recon already waits ~600ms) and score them per section; a carousel
  caught mid-transition is a capture artifact, not a layout delta —
  re-shoot before iterating. Check the paused/reduced-motion state at
  375px too: no horizontal overflow, controls reachable by keyboard.
