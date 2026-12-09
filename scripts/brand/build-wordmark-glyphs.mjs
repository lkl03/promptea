// scripts/brand/build-wordmark-glyphs.mjs
//
// v2.0.0 — the thin "promptea" wordmark as SVG outlines.
//
//   node scripts/brand/build-wordmark-glyphs.mjs
//
// Reads Space Grotesk Light (300, the self-hosted Fontsource WOFF, OFL-1.1)
// and writes components/brand/wordmarkGlyphs.ts: one SVG path per letter, the
// letter's x offset (the font's advance widths plus a little negative
// tracking) and the tight viewBox of the whole word. Outlines rather than
// live text, because:
//   - the logo must look the same before the web font arrives (no swap, no
//     metric shift inside the fixed-ratio logo box) and in print;
//   - each letter is its own <path>, so it can rise in and wave on its own
//     (components/brand/Wordmark.tsx), which SVG <tspan> cannot do;
//   - the same paths can feed raster exports (OG art) without a font.
// Re-run only if the word, the weight or the tracking changes.
//
// Dependency-free on purpose: a WOFF is a TrueType font whose tables are
// zlib-compressed one by one, and the parts we need (head, hhea, maxp, cmap
// format 4, loca, glyf with simple quadratic contours, hmtx) are small.

import { readFile, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

const WEIGHT = Number(process.argv.find((a) => a.startsWith("--weight="))?.slice(9) ?? 400);
const WEIGHT_NAME = { 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold" }[WEIGHT];
if (!WEIGHT_NAME) throw new Error(`unsupported weight ${WEIGHT}`);
const FONT = `node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-${WEIGHT}-normal.woff`;
const OUT = "components/brand/wordmarkGlyphs.ts";
const WORD = "promptea";
/** Letter spacing in font units (per mille of the em): set tight. */
const TRACKING = -12;

function readWoffTables(buf) {
  if (buf.toString("latin1", 0, 4) !== "wOFF") throw new Error("not a WOFF file");
  const numTables = buf.readUInt16BE(12);
  const tables = {};
  for (let i = 0; i < numTables; i++) {
    const at = 44 + i * 20;
    const tag = buf.toString("latin1", at, at + 4);
    const offset = buf.readUInt32BE(at + 4);
    const compLength = buf.readUInt32BE(at + 8);
    const origLength = buf.readUInt32BE(at + 12);
    const raw = buf.subarray(offset, offset + compLength);
    tables[tag] = compLength < origLength ? inflateSync(raw) : Buffer.from(raw);
  }
  return tables;
}

function cmapFormat4(cmap) {
  const n = cmap.readUInt16BE(2);
  for (let i = 0; i < n; i++) {
    const platform = cmap.readUInt16BE(4 + i * 8);
    const encoding = cmap.readUInt16BE(6 + i * 8);
    const offset = cmap.readUInt32BE(8 + i * 8);
    if (platform === 3 && encoding === 1 && cmap.readUInt16BE(offset) === 4) return cmap.subarray(offset);
  }
  throw new Error("no (3,1) format 4 cmap");
}

function glyphIndex(sub, code) {
  const segX2 = sub.readUInt16BE(6);
  const ends = 14;
  const starts = ends + segX2 + 2;
  const deltas = starts + segX2;
  const ranges = deltas + segX2;
  for (let s = 0; s < segX2; s += 2) {
    const end = sub.readUInt16BE(ends + s);
    if (code > end) continue;
    const start = sub.readUInt16BE(starts + s);
    if (code < start) return 0;
    const delta = sub.readInt16BE(deltas + s);
    const rangeOffset = sub.readUInt16BE(ranges + s);
    if (rangeOffset === 0) return (code + delta) & 0xffff;
    const g = sub.readUInt16BE(ranges + s + rangeOffset + (code - start) * 2);
    return g === 0 ? 0 : (g + delta) & 0xffff;
  }
  return 0;
}

/** Contours of a simple glyph: arrays of { x, y, on }. */
function simpleGlyph(glyf, at) {
  const nContours = glyf.readInt16BE(at);
  if (nContours < 0) throw new Error("composite glyphs are not supported");
  const bbox = { xMin: glyf.readInt16BE(at + 2), yMin: glyf.readInt16BE(at + 4), xMax: glyf.readInt16BE(at + 6), yMax: glyf.readInt16BE(at + 8) };
  let p = at + 10;
  const endPts = [];
  for (let i = 0; i < nContours; i++, p += 2) endPts.push(glyf.readUInt16BE(p));
  const nPts = endPts[endPts.length - 1] + 1;
  p += 2 + glyf.readUInt16BE(p); // skip instructions
  const flags = [];
  while (flags.length < nPts) {
    const f = glyf[p++];
    flags.push(f);
    if (f & 8) for (let r = glyf[p++]; r > 0; r--) flags.push(f);
  }
  const coord = (shortBit, sameBit) => {
    const out = [];
    let v = 0;
    for (const f of flags) {
      if (f & shortBit) {
        const d = glyf[p++];
        v += f & sameBit ? d : -d;
      } else if (!(f & sameBit)) {
        v += glyf.readInt16BE(p);
        p += 2;
      }
      out.push(v);
    }
    return out;
  };
  const xs = coord(2, 16);
  const ys = coord(4, 32);
  const contours = [];
  let s = 0;
  for (const e of endPts) {
    const c = [];
    for (let i = s; i <= e; i++) c.push({ x: xs[i], y: ys[i], on: (flags[i] & 1) === 1 });
    contours.push(c);
    s = e + 1;
  }
  return { contours, bbox };
}

const r1 = (n) => Math.round(n * 10) / 10;

/** TrueType quadratic contours → SVG path (y flipped against `top`, x shifted by `dx`). */
function toPath(contours, dx, top) {
  const P = (pt) => `${r1(pt.x + dx)} ${r1(top - pt.y)}`;
  let d = "";
  for (const c of contours) {
    const n = c.length;
    // Start on an on-curve point (or the midpoint of two off-curve ones).
    let startIdx = c.findIndex((q) => q.on);
    let start;
    if (startIdx === -1) {
      start = { x: (c[0].x + c[1].x) / 2, y: (c[0].y + c[1].y) / 2, on: true };
      startIdx = 0;
    } else start = c[startIdx];
    d += `M${P(start)}`;
    let ctrl = null;
    for (let k = 1; k <= n; k++) {
      const q = c[(startIdx + k) % n];
      const atEnd = k === n;
      const target = atEnd ? start : q;
      if (!atEnd && !q.on) {
        if (ctrl) {
          const mid = { x: (ctrl.x + q.x) / 2, y: (ctrl.y + q.y) / 2 };
          d += `Q${P(ctrl)} ${P(mid)}`;
        }
        ctrl = q;
        continue;
      }
      if (ctrl) {
        d += `Q${P(ctrl)} ${P(target)}`;
        ctrl = null;
      } else if (!atEnd) d += `L${P(target)}`;
    }
    d += "Z";
  }
  return d;
}

const tables = readWoffTables(await readFile(FONT));
const { head, hhea, maxp, loca, glyf, hmtx, cmap } = tables;
const unitsPerEm = head.readUInt16BE(18);
const longLoca = head.readInt16BE(50) === 1;
const numGlyphs = maxp.readUInt16BE(4);
const numHMetrics = hhea.readUInt16BE(34);
const sub = cmapFormat4(cmap);
const scale = 1000 / unitsPerEm;

const locaAt = (g) => (longLoca ? loca.readUInt32BE(g * 4) : loca.readUInt16BE(g * 2) * 2);
const advance = (g) => hmtx.readUInt16BE(Math.min(g, numHMetrics - 1) * 4);

const glyphs = [];
let pen = 0;
for (const ch of WORD) {
  const g = glyphIndex(sub, ch.codePointAt(0));
  if (!g || g >= numGlyphs) throw new Error(`no glyph for ${ch}`);
  const { contours, bbox } = simpleGlyph(glyf, locaAt(g));
  const scaled = contours.map((c) => c.map((q) => ({ x: q.x * scale, y: q.y * scale, on: q.on })));
  glyphs.push({ ch, x: pen, adv: advance(g) * scale + TRACKING, contours: scaled, bbox: { xMin: bbox.xMin * scale, xMax: bbox.xMax * scale, yMin: bbox.yMin * scale, yMax: bbox.yMax * scale } });
  pen += advance(g) * scale + TRACKING;
}

const top = Math.max(...glyphs.map((g) => g.bbox.yMax));
const bottom = Math.min(...glyphs.map((g) => g.bbox.yMin));
const left = glyphs[0].x + glyphs[0].bbox.xMin;
const last = glyphs[glyphs.length - 1];
const right = last.x + last.bbox.xMax;
// Letters are emitted from x = 0 (the left edge of the first ink).
// x / w: the letter's cell (pen position and advance), for hit areas.
const letters = glyphs.map((g) => ({ ch: g.ch, x: Math.max(0, r1(g.x - left)), w: r1(g.adv), d: toPath(g.contours, g.x - left, top) }));
const width = Math.ceil(right - left);
const height = Math.ceil(top - bottom);
// Baseline from the top of the box: where descenders start (the "p").
const baseline = r1(top);

const ts = `// components/brand/wordmarkGlyphs.ts — GENERATED by scripts/brand/build-wordmark-glyphs.mjs.
// Do not edit by hand: re-run the script. Outlines of "${WORD}" in Space Grotesk
// ${WEIGHT_NAME} (${WEIGHT}) — Copyright 2020 The Space Grotesk Project Authors, SIL Open Font
// License 1.1 — at 1000 units per em, tracking ${TRACKING}/1000 em, y down.

/** viewBox of the whole word, tight to the ink. */
export const WORDMARK_BOX = { width: ${width}, height: ${height}, baseline: ${baseline} } as const;

/** One path per letter, already positioned in the word; x / w = the letter's advance cell. */
export const WORDMARK_LETTERS: ReadonlyArray<{ ch: string; x: number; w: number; d: string }> = ${JSON.stringify(letters, null, 2)};
`;
await writeFile(OUT, ts);
console.log(`wrote ${OUT}: ${width}×${height}, baseline ${baseline}`);
