// lib/flow/export/zip.ts
//
// v2.0.0 (Flujo v2) — a store-only ZIP writer (no compression), so the flow
// exports download as one file without a new dependency. Text files of a few
// KB gain little from deflate anyway. Deterministic: a fixed DOS date, so the
// same plan always gives the same bytes (and tests can pin them).
//
// Format (APPNOTE 6.3): per file a local header + the bytes; then the central
// directory; then the end-of-central-directory record. Flag bit 11 marks the
// names as UTF-8. Sizes stay far under the 4 GB limit of plain ZIP.

export type ZipFile = { path: string; content: string };

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

/** CRC-32 (IEEE 802.3), the checksum ZIP uses. */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** 2026-01-01 00:00 in DOS format: fixed so the output is reproducible. */
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
const UTF8_FLAG = 0x0800;

export function zipStore(files: readonly ZipFile[]): Uint8Array {
  const enc = new TextEncoder();
  const entries = files.map((f) => {
    const name = enc.encode(f.path.replace(/^\/+/, ""));
    const data = enc.encode(f.content);
    return { name, data, crc: crc32(data) };
  });
  const localSize = entries.reduce((n, e) => n + 30 + e.name.length + e.data.length, 0);
  const centralSize = entries.reduce((n, e) => n + 46 + e.name.length, 0);
  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  let p = 0;
  const u16 = (v: number) => {
    view.setUint16(p, v, true);
    p += 2;
  };
  const u32 = (v: number) => {
    view.setUint32(p, v >>> 0, true);
    p += 4;
  };
  const bytes = (b: Uint8Array) => {
    out.set(b, p);
    p += b.length;
  };

  const offsets: number[] = [];
  for (const e of entries) {
    offsets.push(p);
    u32(0x04034b50);
    u16(20); // version needed: 2.0
    u16(UTF8_FLAG);
    u16(0); // stored
    u16(DOS_TIME);
    u16(DOS_DATE);
    u32(e.crc);
    u32(e.data.length);
    u32(e.data.length);
    u16(e.name.length);
    u16(0); // extra
    bytes(e.name);
    bytes(e.data);
  }
  const centralStart = p;
  entries.forEach((e, i) => {
    u32(0x02014b50);
    u16(20); // made by
    u16(20); // needed
    u16(UTF8_FLAG);
    u16(0);
    u16(DOS_TIME);
    u16(DOS_DATE);
    u32(e.crc);
    u32(e.data.length);
    u32(e.data.length);
    u16(e.name.length);
    u16(0); // extra
    u16(0); // comment
    u16(0); // disk
    u16(0); // internal attributes
    u32(0); // external attributes
    u32(offsets[i]!);
    bytes(e.name);
  });
  const centralEnd = p;
  u32(0x06054b50);
  u16(0);
  u16(0);
  u16(entries.length);
  u16(entries.length);
  u32(centralEnd - centralStart);
  u32(centralStart);
  u16(0); // comment
  return out;
}
