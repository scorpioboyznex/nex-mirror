#!/usr/bin/env node
// Visual diff loop: compare target vs mirror screenshots, print similarity
// scores — overall, content-only (anti-inflation), and per section.
// Usage:
//   npm run shots -- <target.png> <mirror.png> [threshold=90]
//   npm run shots -- <target.png> <mirror.png> --sections sections.json
//   npm run shots -- <target.png> <mirror.png> --section hero:0:900 --section footer:3000:end
// sections.json: [{"name":"hero","y0":0,"y1":900}, ...]  (y in target px)
// Exit 0 = overall and every section >= threshold, 2 = below / mismatch, 1 = error.
// Supports 8-bit non-interlaced PNG (what browsers screenshot to).
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

function decodePng(file) {
  const buf = readFileSync(file);
  if (buf.subarray(1, 4).toString() !== "PNG") throw new Error(`${file} is not a PNG`);
  let off = 8, width, height, bitDepth, colorType, interlace;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.subarray(off + 4, off + 8).toString();
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9]; interlace = data[12];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0 || ![0, 2, 4, 6].includes(colorType))
    throw new Error(`${file}: only 8-bit non-interlaced PNG supported (got depth=${bitDepth} type=${colorType} interlace=${interlace})`);
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = px.subarray(y * stride, (y + 1) * stride);
    const prev = y ? px.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? out[x - channels] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= channels ? prev[x - channels] : 0;
      let v = row[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[x] = v & 0xff;
    }
  }
  // Normalize to RGB.
  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    if (channels === 1 || channels === 2) rgb.set([px[i * channels], px[i * channels], px[i * channels]], i * 3);
    else rgb.set(px.subarray(i * channels, i * channels + 3), i * 3);
  }
  return { width, height, rgb };
}


// Dominant background color (quantized mode, sampled) — used to tell
// content pixels from blank background so a mostly-empty page cannot
// inflate the score.
function dominantBg(img) {
  const counts = new Map();
  for (let i = 0; i < img.width * img.height; i += 4) {
    const key = (img.rgb[i * 3] >> 4) << 8 | (img.rgb[i * 3 + 1] >> 4) << 4 | (img.rgb[i * 3 + 2] >> 4);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let best = 0, bestN = -1;
  for (const [k, n] of counts) if (n > bestN) { best = k; bestN = n; }
  return [((best >> 8) & 15) * 17, ((best >> 4) & 15) * 17, (best & 15) * 17];
}

function scoreRange(ta, tb, y0, y1, bgA, bgB) {
  const h = Math.max(0, Math.min(y1, ta.height, tb.height) - y0);
  if (!h) return null;
  let diff = 0, contentDiff = 0, contentPx = 0;
  for (let y = y0; y < y0 + h; y++) {
    for (let x = 0; x < ta.width; x++) {
      const i = (y * ta.width + x) * 3;
      const d = Math.abs(ta.rgb[i] - tb.rgb[i]) +
                Math.abs(ta.rgb[i + 1] - tb.rgb[i + 1]) +
                Math.abs(ta.rgb[i + 2] - tb.rgb[i + 2]);
      diff += d;
      const distBg = (img, bg) =>
        Math.abs(img.rgb[i] - bg[0]) + Math.abs(img.rgb[i + 1] - bg[1]) + Math.abs(img.rgb[i + 2] - bg[2]);
      if (distBg(ta, bgA) > 72 || distBg(tb, bgB) > 72) { contentPx++; contentDiff += d; }
    }
  }
  const totalPx = ta.width * h;
  return {
    height: h,
    overall: 100 * (1 - diff / (totalPx * 3 * 255)),
    content: contentPx ? 100 * (1 - contentDiff / (contentPx * 3 * 255)) : 100,
    contentRatio: contentPx / totalPx,
  };
}

const argv = process.argv.slice(2);
const positional = [];
const sections = [];
let threshold = 90;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--sections") {
    const cfg = JSON.parse(readFileSync(argv[++i], "utf8"));
    for (const s of cfg) sections.push({ name: s.name, y0: s.y0 ?? 0, y1: s.y1 ?? Infinity });
  } else if (a === "--section") {
    const [name, y0, y1] = argv[++i].split(":");
    sections.push({ name, y0: Number(y0 ?? 0), y1: y1 === "end" || y1 === undefined ? Infinity : Number(y1) });
  } else if (a === "--threshold") {
    threshold = Number(argv[++i]);
  } else positional.push(a);
}
const [a, b, thresholdArg] = positional;
if (!a || !b) {
  console.error("usage: npm run shots -- <target.png> <mirror.png> [threshold=90] [--sections sections.json]");
  process.exit(1);
}
if (thresholdArg !== undefined) threshold = Number(thresholdArg);
const ta = decodePng(a), tb = decodePng(b);
console.log(`target: ${ta.width}x${ta.height}\nmirror: ${tb.width}x${tb.height}`);
if (ta.width !== tb.width) {
  console.error("WIDTH MISMATCH: shoot both at the same viewport width before comparing.");
  process.exit(2);
}
const bgA = dominantBg(ta), bgB = dominantBg(tb);
const full = scoreRange(ta, tb, 0, Infinity, bgA, bgB);
console.log(`similarity: ${full.overall.toFixed(2)}% over ${full.height}px height (threshold ${threshold}%)`);
console.log(`content-only similarity: ${full.content.toFixed(2)}% ` +
  `(content pixels ${(full.contentRatio * 100).toFixed(1)}% of frame)`);
if (full.contentRatio < 0.15 && full.overall - full.content > 5)
  console.log("WARNING: score is inflated by blank background — trust the content-only score.");
if (ta.height !== tb.height)
  console.log(`height delta: ${Math.abs(ta.height - tb.height)}px — check section spacing.`);

let failed = full.overall < threshold;
for (const s of sections) {
  const r = scoreRange(ta, tb, s.y0, s.y1, bgA, bgB);
  if (!r) { console.log(`section ${s.name}: out of range (y ${s.y0}-${s.y1})`); failed = true; continue; }
  const ok = r.overall >= threshold;
  if (!ok) failed = true;
  console.log(`section ${s.name}: ${r.overall.toFixed(2)}% overall, ${r.content.toFixed(2)}% content ` +
    `(${r.height}px, content ${(r.contentRatio * 100).toFixed(1)}%) ${ok ? "PASS" : "FAIL"}`);
}
if (failed) {
  console.error("BELOW THRESHOLD: iterate on the biggest visual delta, then re-shoot.");
  process.exit(2);
}
console.log("PASS: mirror is within threshold.");
