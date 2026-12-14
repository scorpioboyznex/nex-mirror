#!/usr/bin/env node
// Visual diff loop: compare target vs mirror screenshots, print a similarity
// score. Usage: npm run shots -- <target.png> <mirror.png> [threshold=90]
// Exit 0 = score >= threshold, 2 = below threshold / size mismatch, 1 = error.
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

const [a, b, thresholdArg] = process.argv.slice(2);
if (!a || !b) { console.error("usage: npm run shots -- <target.png> <mirror.png> [threshold=90]"); process.exit(1); }
const threshold = Number(thresholdArg ?? 90);
const ta = decodePng(a), tb = decodePng(b);
console.log(`target: ${ta.width}x${ta.height}\nmirror: ${tb.width}x${tb.height}`);
if (ta.width !== tb.width) {
  console.error("WIDTH MISMATCH: shoot both at the same viewport width before comparing.");
  process.exit(2);
}
const h = Math.min(ta.height, tb.height);
let diff = 0;
for (let i = 0; i < ta.width * h * 3; i++) diff += Math.abs(ta.rgb[i] - tb.rgb[i]);
const score = 100 * (1 - diff / (ta.width * h * 3 * 255));
console.log(`similarity: ${score.toFixed(2)}% over ${h}px height (threshold ${threshold}%)`);
if (ta.height !== tb.height)
  console.log(`height delta: ${Math.abs(ta.height - tb.height)}px — check section spacing.`);
if (score < threshold) { console.error("BELOW THRESHOLD: iterate on the biggest visual delta, then re-shoot."); process.exit(2); }
console.log("PASS: mirror is within threshold.");
