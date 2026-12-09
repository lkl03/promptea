// app/api/share/card/route.tsx
//
// v1.8.0 — the dynamic Open Graph image of a shared result:
//   /api/share/card?s=72&o=88&b=80.65.40.55.90.70&p=code&t=claude&lang=es
//
// It renders ONLY what lib/share/card.ts decodes — numbers and enum values — so
// it cannot be used to render arbitrary text, and it never sees the prompt.
// Anything invalid falls back to a neutral Promptea card (never an error image,
// so a broken link still unfurls). The response is a pure function of the URL:
// cacheable for a long time.

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BREAKDOWN_ORDER, bandColor, decodeCard, qualityBand, targetLabel } from "@/lib/share/card";
import { purposeLabel } from "@/lib/purposes";
import { isLang, imageLang } from "@/lib/domain";

export const runtime = "nodejs";

const W = 1200;
const H = 630;

const COPY = {
  es: {
    score: "Puntaje",
    original: "Original",
    optimized: "Optimizado",
    tagline: "Analizá y optimizá tus prompts",
    bands: { weak: "Débil", fair: "Regular", good: "Bueno", excellent: "Excelente" },
    criteria: { clarity: "Claridad", context: "Contexto", constraints: "Restricciones", output: "Formato de salida", verifiability: "Verificabilidad", safety: "Seguridad" },
  },
  en: {
    score: "Score",
    original: "Original",
    optimized: "Optimized",
    tagline: "Analyze and optimize your prompts",
    bands: { weak: "Weak", fair: "Fair", good: "Good", excellent: "Excellent" },
    criteria: { clarity: "Clarity", context: "Context", constraints: "Constraints", output: "Output format", verifiability: "Verifiability", safety: "Safety" },
  },
  pt: {
    score: "Pontuação",
    original: "Original",
    optimized: "Otimizado",
    tagline: "Analise e otimize seus prompts",
    bands: { weak: "Fraco", fair: "Regular", good: "Bom", excellent: "Excelente" },
    criteria: { clarity: "Clareza", context: "Contexto", constraints: "Restrições", output: "Formato de saída", verifiability: "Verificabilidade", safety: "Segurança" },
  },
  // v1.8.7: next/og has no CJK font (Han characters would render as empty boxes):
  // the Chinese card is written in English, like the other images (lib/domain.ts imageLang).
  zh: {
    score: "Score",
    original: "Original",
    optimized: "Optimized",
    tagline: "Analyze and optimize your prompts",
    bands: { weak: "Weak", fair: "Fair", good: "Good", excellent: "Excellent" },
    criteria: { clarity: "Clarity", context: "Context", constraints: "Constraints", output: "Output format", verifiability: "Verifiability", safety: "Safety" },
  },
} as const;

async function pngDataUri(file: string): Promise<string | null> {
  try {
    const buf = await readFile(join(process.cwd(), "public", "brand", file));
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const langParam = url.searchParams.get("lang");
  const lang = isLang(langParam) ? langParam : "es";
  const c = COPY[lang];
  const data = decodeCard(url.searchParams);
  const [mascot, wordmark] = await Promise.all([pngDataUri("mascot-og.png"), pngDataUri("wordmark-og.png")]);

  const bg = "radial-gradient(circle at 12% 6%, rgba(196,167,255,0.16), rgba(14,14,16,0) 46%), radial-gradient(circle at 92% 94%, rgba(166,243,192,0.16), rgba(14,14,16,0) 50%), linear-gradient(160deg, #17171a 0%, #0e0e10 60%, #121214 100%)";

  const logo = (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {wordmark ? <img src={wordmark} width={230} height={Math.round((230 * 264) / 1400)} alt="" /> : <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>Promptea</div>}
      <div style={{ display: "flex", fontSize: 24, color: "#a1a1aa" }}>promptea.me</div>
    </div>
  );

  // Fallback: no valid score → the plain brand card.
  if (!data) {
    return new ImageResponse(
      (
        <div style={{ display: "flex", width: W, height: H, alignItems: "center", justifyContent: "space-between", padding: "0 84px", background: bg }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {wordmark ? <img src={wordmark} width={520} height={Math.round((520 * 264) / 1400)} alt="" /> : null}
            <div style={{ display: "flex", marginTop: 40, fontSize: 52, fontWeight: 700, color: "#f4f4f5" }}>{c.tagline}</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {mascot ? <img src={mascot} width={360} height={Math.round((360 * 378) / 493)} alt="" /> : null}
        </div>
      ),
      { width: W, height: H }
    );
  }

  const main = data.optimizedScore ?? data.score;
  const hasAfter = data.optimizedScore !== null && data.optimizedScore !== data.score;
  const meta = [data.purpose ? purposeLabel(data.purpose, imageLang(lang)) : null, data.target ? targetLabel(data.target) : null].filter(Boolean).join(" · ");

  const res = new ImageResponse(
    (
      <div style={{ display: "flex", width: W, height: H, flexDirection: "column", padding: "44px 64px", background: bg, color: "#f4f4f5" }}>
        {logo}

        <div style={{ display: "flex", flex: 1, alignItems: "center", marginTop: 8 }}>
          {/* Score */}
          <div style={{ display: "flex", flexDirection: "column", width: 470 }}>
            <div style={{ display: "flex", fontSize: 26, color: "#a1a1aa" }}>{c.score}</div>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              {hasAfter ? (
                <>
                  <div style={{ display: "flex", fontSize: 96, fontWeight: 700, color: "#8b8b93", lineHeight: 1 }}>{data.score}</div>
                  <div style={{ display: "flex", fontSize: 56, margin: "0 18px", color: "#8b8b93" }}>→</div>
                </>
              ) : null}
              <div style={{ display: "flex", fontSize: hasAfter ? 190 : 230, fontWeight: 700, color: bandColor(main, "dark"), lineHeight: 1 }}>{main}</div>
              <div style={{ display: "flex", fontSize: 56, fontWeight: 700, color: bandColor(main, "dark"), marginLeft: 6 }}>%</div>
            </div>
            <div style={{ display: "flex", marginTop: 12, fontSize: 34, fontWeight: 700, color: bandColor(main, "dark") }}>{c.bands[qualityBand(main)]}</div>
            {hasAfter ? (
              <div style={{ display: "flex", marginTop: 6, fontSize: 24, color: "#a1a1aa" }}>
                {c.original} {data.score} · {c.optimized} {data.optimizedScore}
              </div>
            ) : null}
            {meta ? <div style={{ display: "flex", marginTop: 14, fontSize: 24, color: "#a1a1aa" }}>{meta}</div> : null}
          </div>

          {/* Breakdown */}
          <div style={{ display: "flex", flex: 1, flexDirection: "column", marginLeft: 40 }}>
            {data.breakdown ? (
              BREAKDOWN_ORDER.map((k, i) => (
                <div key={k} style={{ display: "flex", flexDirection: "column", marginBottom: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#f4f4f5" }}>
                    <div style={{ display: "flex" }}>{c.criteria[k]}</div>
                    <div style={{ display: "flex", fontWeight: 700 }}>{data.breakdown![i]}</div>
                  </div>
                  <div style={{ display: "flex", height: 16, marginTop: 6, borderRadius: 8, background: "rgba(255,255,255,0.12)" }}>
                    <div style={{ display: "flex", width: `${data.breakdown![i]}%`, height: 16, borderRadius: 8, background: bandColor(data.breakdown![i], "dark") }} />
                  </div>
                </div>
              ))
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              mascot ? <img src={mascot} width={300} height={Math.round((300 * 378) / 493)} alt="" style={{ marginLeft: 120 }} /> : null
            )}
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 22, color: "#a1a1aa" }}>{c.tagline}</div>
      </div>
    ),
    { width: W, height: H }
  );
  res.headers.set("Cache-Control", "public, max-age=86400, s-maxage=31536000, immutable");
  return res;
}
