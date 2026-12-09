// app/[lang]/opengraph-image.tsx — v1.8.0; v2.0.0: Pure Glass. Default Open Graph
// image: the v2 wordmark and the mint mascot over the dark grey canvas (artwork
// rendered from the live components by scripts/brand/build-og-assets.mjs). Pages that need their own image
// (articles, share cards) define theirs; everything else inherits this one.
// Rendered at build time for every locale (generateStaticParams), so it never
// runs on a request and the assets are read from the repo, not the network.

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LANGS, toLang } from "@/lib/domain";

export const alt = "Promptea";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

const COPY = {
  es: { tagline: "Analizá y optimizá tus prompts", sub: "ChatGPT · Claude · Gemini · Grok · DeepSeek" },
  en: { tagline: "Analyze and optimize your prompts", sub: "ChatGPT · Claude · Gemini · Grok · DeepSeek" },
  pt: { tagline: "Analise e otimize seus prompts", sub: "ChatGPT · Claude · Gemini · Grok · DeepSeek" },
  // v1.8.7: next/og ships no CJK font, and Han characters would render as empty boxes ("tofu").
  // The Chinese card is the brand artwork with Latin text — the tagline in English and the
  // model families Chinese readers look for — instead of bundling a Chinese font subset.
  // lib/__tests__/i18n.zh.test.ts keeps every image text of /zh free of Han characters.
  zh: { tagline: "Analyze and optimize your prompts", sub: "DeepSeek · Kimi · Qwen · GLM · Doubao" },
} as const;

async function dataUri(file: string): Promise<string> {
  const buf = await readFile(join(process.cwd(), "public", "brand", file));
  return `data:image/png;base64,${buf.toString("base64")}`;
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = toLang(raw);
  const copy = COPY[lang];
  const [mascot, wordmark] = await Promise.all([dataUri("mascot-og.png"), dataUri("wordmark-og.png")]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 84px",
          background:
            "radial-gradient(circle at 12% 6%, rgba(196,167,255,0.16), rgba(14,14,16,0) 46%), radial-gradient(circle at 92% 94%, rgba(166,243,192,0.16), rgba(14,14,16,0) 50%), linear-gradient(160deg, #17171a 0%, #0e0e10 60%, #121214 100%)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 640 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={wordmark} width={520} height={Math.round((520 * 264) / 1400)} alt="" />
          <div style={{ marginTop: 40, fontSize: 52, fontWeight: 700, color: "#f4f4f5", lineHeight: 1.15 }}>{copy.tagline}</div>
          <div style={{ marginTop: 18, fontSize: 28, color: "#a1a1aa" }}>{copy.sub}</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mascot} width={400} height={Math.round((400 * 378) / 493)} alt="" />
      </div>
    ),
    { ...size }
  );
}
