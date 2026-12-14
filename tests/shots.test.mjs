// Fixture tests for scripts/shot-report.mjs and scripts/gen-tokens.mjs.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const root = new URL("..", import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), "nex-mirror-test-"));

// Minimal 8-bit RGB PNG writer for fixtures.
function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      return c >>> 0;
    });
  }
  let c = 0xffffffff;
  for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function writePng(file, width, height, pixel) {
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y);
      raw.set([r, g, b], y * (1 + width * 3) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(file, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]));
}
function shots(...args) {
  try {
    return { code: 0, out: execFileSync("node", [join(root, "scripts/shot-report.mjs"), ...args], { encoding: "utf8" }) };
  } catch (e) {
    return { code: e.status, out: `${e.stdout ?? ""}${e.stderr ?? ""}` };
  }
}

test("identical images score 100% overall and content", () => {
  const a = join(dir, "a.png"), b = join(dir, "b.png");
  const px = (x, y) => (y < 50 ? [10, 20, 60] : [240, 240, 240]);
  writePng(a, 100, 100, px); writePng(b, 100, 100, px);
  const r = shots(a, b);
  assert.equal(r.code, 0);
  assert.match(r.out, /similarity: 100\.00%/);
  assert.match(r.out, /content-only similarity: 100\.00%/);
});

test("per-section scores isolate a broken section", () => {
  const a = join(dir, "c.png"), b = join(dir, "d.png");
  writePng(a, 100, 200, (x, y) => (y < 100 ? [20, 20, 20] : [200, 30, 30]));
  // Mirror: hero matches, footer completely wrong color.
  writePng(b, 100, 200, (x, y) => (y < 100 ? [20, 20, 20] : [30, 30, 200]));
  const cfg = join(dir, "sections.json");
  writeFileSync(cfg, JSON.stringify([
    { name: "hero", y0: 0, y1: 100 },
    { name: "footer", y0: 100, y1: 200 },
  ]));
  const r = shots(a, b, "--sections", cfg);
  assert.equal(r.code, 2);
  assert.match(r.out, /section hero: 100\.00%.*PASS/);
  assert.match(r.out, /section footer: .*FAIL/);
});

test("blank-page inflation is flagged and content score exposes it", () => {
  const a = join(dir, "e.png"), b = join(dir, "f.png");
  // Mostly white page; small content block in a totally different place/color.
  writePng(a, 200, 200, (x, y) => (x < 20 && y < 20 ? [0, 0, 0] : [255, 255, 255]));
  writePng(b, 200, 200, (x, y) => (x >= 180 && y >= 180 ? [255, 0, 0] : [255, 255, 255]));
  const r = shots(a, b);
  assert.match(r.out, /similarity: 9[0-9]\./); // overall looks great…
  assert.match(r.out, /WARNING: score is inflated by blank background/);
  const content = Number(r.out.match(/content-only similarity: ([\d.]+)%/)[1]);
  assert.ok(content < 80, `content score ${content} should expose the mismatch`);
});

test("gen-tokens output matches design-tokens.json exactly", () => {
  execFileSync("node", [join(root, "scripts/gen-tokens.mjs")], { encoding: "utf8" });
  const tokens = JSON.parse(readFileSync(join(root, "src/tokens/design-tokens.json"), "utf8"));
  const css = readFileSync(join(root, "app/tokens.generated.css"), "utf8");
  assert.ok(css.includes(`--mirror-bg: ${tokens.color.bg};`));
  assert.ok(css.includes(`--mirror-accent: ${tokens.color.accent};`));
  assert.ok(css.includes(`--mirror-radius-card: ${tokens.radius.card};`));
  const globals = readFileSync(join(root, "app/globals.css"), "utf8");
  assert.ok(!globals.includes(tokens.color.bg), "globals.css must not hand-mirror token values");
});
