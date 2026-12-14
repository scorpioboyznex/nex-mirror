#!/usr/bin/env node
// Built-in screenshot/recon capture for the mirror loop.
//
// Usage:
//   npm run recon -- <url> [--out .mirror/recon] [--timeout 30000]
//   npm run recon -- http://localhost:3000 --out .mirror/verify
//
// Captures desktop (1440px) and mobile (375px) screenshots. With
// Playwright installed they are true full-page shots; without it the
// script falls back to a system Chromium headless screenshot (viewport
// only) and says so in the manifest. If no browser can be driven at
// all — or the network/proxy refuses the target — it exits non-zero
// with the real error and what to do next. It never fabricates shots,
// and it does not bypass logins, paywalls or CAPTCHAs.
//
// Optional, for full-page capture:
//   npm i -D playwright && npx playwright install chromium
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith("--"));
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
if (!url) {
  console.error("usage: npm run recon -- <url> [--out .mirror/recon] [--timeout 30000]");
  process.exit(1);
}
const outDir = opt("out", ".mirror/recon");
const timeout = Number(opt("timeout", "30000"));
mkdirSync(outDir, { recursive: true });

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 375, height: 812 },
];

function fail(stage, err) {
  console.error(`\nRECON FAILED at ${stage}: ${err?.message ?? err}`);
  console.error(
    [
      "What to try:",
      "  1. Check the URL is reachable from this machine (curl -I <url>).",
      "     ERR_TUNNEL_CONNECTION_FAILED / proxy errors mean this",
      "     environment's network refuses the target — capture from a",
      "     machine with direct access, or mirror a local copy.",
      "  2. For full-page capture install the optional browser:",
      "       npm i -D playwright && npx playwright install chromium",
      "  3. Or screenshot manually and save as:",
      `       ${join(outDir, "desktop.png")}  (1440px wide)`,
      `       ${join(outDir, "mobile.png")}   (375px wide)`,
      "     then continue with: npm run shots -- <target.png> <mirror.png>",
    ].join("\n"),
  );
  process.exit(1);
}

function findChromium() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const c of candidates) if (existsSync(c)) return c;
  // Playwright browser cache (present when playwright was installed before).
  const cache = join(homedir(), ".cache", "ms-playwright");
  if (existsSync(cache)) {
    for (const dir of readdirSync(cache).sort().reverse()) {
      for (const rel of [
        "chrome-linux64/chrome",
        "chrome-headless-shell-linux64/chrome-headless-shell",
        "chrome-linux/chrome",
      ]) {
        const p = join(cache, dir, rel);
        if (existsSync(p)) return p;
      }
    }
  }
  return null;
}

async function loadPlaywright() {
  for (const mod of ["playwright", "playwright-core"]) {
    try {
      return { pw: await import(mod), name: mod };
    } catch { /* not installed — try next */ }
  }
  return null;
}

const manifest = { url, capturedAt: new Date().toISOString(), engine: null, shots: [], warnings: [] };

async function captureWithPlaywright(pw) {
  const executablePath = findChromium() ?? undefined;
  const browser = await pw.chromium.launch({ executablePath });
  try {
    for (const vp of VIEWPORTS) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.goto(url, { waitUntil: "networkidle", timeout }).catch(async (e) => {
        // networkidle can hang on long-polling pages; a loaded DOM still shoots.
        if (!/Timeout/i.test(e.message)) throw e;
        manifest.warnings.push(`${vp.name}: networkidle timed out, shot after DOM load`);
      });
      await page.waitForTimeout(600); // let hero animation settle to a mid-frame
      const file = join(outDir, `${vp.name}.png`);
      await page.screenshot({ path: file, fullPage: true });
      manifest.shots.push({ name: vp.name, file, width: vp.width, fullPage: true });
      console.log(`captured ${file} (${vp.width}px, full page)`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

function captureWithChromiumCli(bin) {
  manifest.warnings.push(
    "Playwright not installed: viewport-only screenshots via Chromium CLI. " +
      "Install playwright for true full-page capture (see script header).",
  );
  for (const vp of VIEWPORTS) {
    const file = join(outDir, `${vp.name}.png`);
    const r = spawnSync(
      bin,
      [
        "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
        `--window-size=${vp.width},${vp.height}`,
        `--virtual-time-budget=${Math.min(timeout, 15000)}`,
        `--screenshot=${file}`, url,
      ],
      { encoding: "utf8", timeout: timeout + 15000 },
    );
    if (r.status !== 0 || !existsSync(file)) {
      throw new Error(
        `Chromium screenshot failed for ${vp.name} (exit ${r.status}): ` +
          `${(r.stderr || r.stdout || "").trim().split("\n").slice(-3).join(" ")}`,
      );
    }
    manifest.shots.push({ name: vp.name, file, width: vp.width, fullPage: false });
    console.log(`captured ${file} (${vp.width}px, viewport only)`);
  }
}

const loaded = await loadPlaywright();
try {
  if (loaded) {
    manifest.engine = loaded.name;
    await captureWithPlaywright(loaded.pw);
  } else {
    const bin = findChromium();
    if (!bin) fail("browser discovery", new Error("no Playwright and no Chromium binary found"));
    manifest.engine = `chromium-cli (${bin})`;
    captureWithChromiumCli(bin);
  }
} catch (err) {
  fail("capture", err);
}

writeFileSync(join(outDir, "recon.json"), JSON.stringify(manifest, null, 2) + "\n");
for (const w of manifest.warnings) console.warn(`warning: ${w}`);
console.log(`manifest: ${join(outDir, "recon.json")}`);
