// v2.0.0 — the site stylesheet as one string, for the tests that read it.
//
// app/globals.css is an index since v2.0: `@import "tailwindcss"` and then the
// local partials under app/styles/ (tokens, legacy themes, primitives, one file
// per section). Tailwind's PostCSS plugin inlines those imports at build time,
// so what ships is still one stylesheet. The source-contract tests (contrast,
// overlay token, zh fonts, theme blocks, benchmark picker) assert on that
// shipped text, not on where a rule happens to live — this helper rebuilds it
// the same way: every `@import` of a relative path is replaced by the file's
// own (recursively inlined) content, in order. Package imports such as
// "tailwindcss" are left as they are.
//
// Line endings are normalised to "\n" so a CRLF checkout matches the same
// multi-line patterns as an LF one.

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const IMPORT_RE = /^[ \t]*@import\s+(?:url\()?\s*["'](\.{1,2}\/[^"']+)["']\s*\)?[^;\n]*;[ \t]*$/gm;

function inline(file: string, seen: Set<string>): string {
  const abs = resolve(file);
  if (seen.has(abs)) throw new Error(`css helper: circular @import of ${abs}`);
  const next = new Set(seen).add(abs);
  const src = readFileSync(abs, "utf8").replace(/\r\n/g, "\n");
  return src.replace(IMPORT_RE, (_line, rel: string) => inline(join(dirname(abs), rel), next));
}

/** app/globals.css with every local `@import` inlined in order (what Tailwind bundles). */
export function readSiteCss(root: string = process.cwd()): string {
  return inline(join(root, "app", "globals.css"), new Set());
}
