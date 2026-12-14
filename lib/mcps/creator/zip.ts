// lib/mcps/creator/zip.ts
//
// v2.1.0 — a minimal ZIP writer for the MCP creator's download. It runs in the
// browser (no upload, no server work, no dependency): files are stored without
// compression (a generated project is a few KB), names are UTF-8 (flag bit 11),
// and every entry carries its CRC-32 so unzip tools can check it.
// Format: PKWARE APPNOTE 6.3 (local headers, central directory, end record).

export type ZipInput = { path: string; content: string | Uint8Array };

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** MS-DOS time and date fields (2-second precision, years 1980–2107). */
export function dosDateTime(d: Date): { time: number; date: number } {
  const year = Math.min(2107, Math.max(1980, d.getFullYear()));
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

/** Relative, forward-slash paths only: no root, no "..", no backslashes. */
export function isSafeZipPath(p: string): boolean {
  return p.length > 0 && p.length <= 240 && !p.startsWith("/") && !p.includes("\\") && !/^[A-Za-z]:/.test(p) && p.split("/").every((s) => s !== "" && s !== "." && s !== "..");
}

const UTF8 = 0x0800;
const MADE_BY_UNIX = (3 << 8) | 20;
const FILE_MODE = (0o100644 << 16) >>> 0;

export function createZip(files: readonly ZipInput[], when: Date = new Date()): Uint8Array<ArrayBuffer> {
  if (files.length > 1000) throw new Error("too many files");
  const enc = new TextEncoder();
  const { time, date } = dosDateTime(when);
  const entries = files.map((f) => {
    if (!isSafeZipPath(f.path)) throw new Error(`unsafe path: ${f.path}`);
    const name = enc.encode(f.path);
    const data = typeof f.content === "string" ? enc.encode(f.content) : f.content;
    return { name, data, crc: crc32(data) };
  });

  const localSize = entries.reduce((n, e) => n + 30 + e.name.length + e.data.length, 0);
  const centralSize = entries.reduce((n, e) => n + 46 + e.name.length, 0);
  const out = new Uint8Array(new ArrayBuffer(localSize + centralSize + 22));
  const view = new DataView(out.buffer);
  let at = 0;
  const u16 = (v: number) => {
    view.setUint16(at, v, true);
    at += 2;
  };
  const u32 = (v: number) => {
    view.setUint32(at, v >>> 0, true);
    at += 4;
  };
  const bytes = (b: Uint8Array) => {
    out.set(b, at);
    at += b.length;
  };

  const offsets: number[] = [];
  for (const e of entries) {
    offsets.push(at);
    u32(0x04034b50);
    u16(20); // version needed
    u16(UTF8);
    u16(0); // stored
    u16(time);
    u16(date);
    u32(e.crc);
    u32(e.data.length);
    u32(e.data.length);
    u16(e.name.length);
    u16(0); // extra
    bytes(e.name);
    bytes(e.data);
  }

  const centralStart = at;
  entries.forEach((e, i) => {
    u32(0x02014b50);
    u16(MADE_BY_UNIX);
    u16(20);
    u16(UTF8);
    u16(0);
    u16(time);
    u16(date);
    u32(e.crc);
    u32(e.data.length);
    u32(e.data.length);
    u16(e.name.length);
    u16(0); // extra
    u16(0); // comment
    u16(0); // disk
    u16(0); // internal attributes
    u32(FILE_MODE);
    u32(offsets[i]!);
    bytes(e.name);
  });

  const centralLength = at - centralStart;
  u32(0x06054b50);
  u16(0);
  u16(0);
  u16(entries.length);
  u16(entries.length);
  u32(centralLength);
  u32(centralStart);
  u16(0); // comment
  return out;
}
