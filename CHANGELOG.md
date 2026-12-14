# Changelog

## 1.1.0 — 2026-12-14

Fixes from the first end-to-end test (mirroring apple.com locally):

- **Built-in recon capture** (`npm run recon -- <url>`): desktop 1440px +
  mobile 375px screenshots with a `recon.json` manifest. Full-page with
  optional Playwright; viewport-only Chromium CLI fallback; clear,
  honest failure (proxy/network refusal) with next steps instead of
  silent or fabricated shots.
- **Per-section visual diff**: `--section name:y0:y1` / `--sections
  sections.json` ranges scored individually; any failing section fails
  the run.
- **Anti-inflation content score**: content-only similarity (pixels that
  differ from the dominant background) reported alongside the overall
  score, with a warning when blank background inflates the result.
- **Token auto-sync**: `app/tokens.generated.css` is generated from
  `design-tokens.json` on `predev`/`prebuild`; hand-mirrored CSS
  variables removed from `globals.css`.
- **Carousel/animation guidance** in `AGENTS.md`: recon inventories
  motion (mechanism, timing, pause behavior), mirroring rules,
  reduced-motion requirements, mid-frame verification.
- Fixture tests (`npm test`, 4 tests) covering identical/section/
  inflation scoring and token generation; CI runs them.
