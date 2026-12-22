// lib/modelPrices.ts
//
// v2.1.2 — public API list prices of the models in the registry, per million
// tokens, as each provider prints them on its own pricing page. Shown on
// /models/pricing, on every model card and in their markdown twins.
//
// Policy, same as lib/models.ts: only the provider's own page counts, every
// entry has the page and the day it was read, and a number the page does not
// give is `null`, never a guess. These are LIST prices: no batch, priority,
// regional or promotional discounts. Perplexity is absent on purpose: its Agent
// API bills the tokens of whichever model an effort level runs on plus tool
// calls, so a level has no price of its own.
//
// Not to be confused with lib/ai/pricing.ts, the app's own spending guard.
// Evidence: docs/release/v2.1.2/models-verification.md.

import { pick, type Lang } from "@/lib/domain";
import { currentModels } from "@/lib/seo/facts";

type L = Record<Lang, string>;

export type Rate = {
  input: number;
  /** Cached (repeated) input; null when the provider does not publish it. */
  cached: number | null;
  output: number;
};

export type ModelPrice = Rate & {
  currency: "USD" | "CNY";
  /** A second published rate: a long-prompt tier, peak hours or audio. */
  alt?: Rate & { when: L };
  /** A dated change the provider has already announced. */
  next?: Rate & { from: string };
  sourceUrl: string;
  checkedAt: string;
};

const CHECKED = "2026-12-22";

const URLS = {
  openai: "https://developers.openai.com/api/docs/pricing",
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  google: (id: string) => `https://aistudio.google.com/docs/models/${id}`,
  xai: "https://docs.grok.com/developers/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing",
  moonshot: "https://platform.kimi.ai/docs/pricing/chat",
  alibaba: "https://www.alibabacloud.com/help/en/model-studio/model-pricing",
  zai: "https://docs.z.ai/guides/overview/pricing.md",
  minimax: "https://platform.minimax.io/docs/pricing/overview.md",
  volcengine: "https://docs.volcengine.com/docs/ark/model-pricing?lang=zh",
} as const;

const over = (tokens: string): L => ({
  en: `prompts over ${tokens} tokens`,
  es: `prompts de más de ${tokens} tokens`,
  pt: `prompts com mais de ${tokens} tokens`,
  zh: `提示词超过${tokens} token`,
});

const PEAK: L = {
  en: "peak hours: Monday to Friday, 01:00–04:00 and 06:00–10:00 UTC",
  es: "hora pico: lunes a viernes, 01:00–04:00 y 06:00–10:00 UTC",
  pt: "horário de pico: segunda a sexta, 01:00–04:00 e 06:00–10:00 UTC",
  zh: "高峰时段：周一至周五，UTC 01:00–04:00和06:00–10:00",
};

const AUDIO: L = { en: "audio input", es: "entrada de audio", pt: "entrada de áudio", zh: "音频输入" };

const r = (input: number, cached: number | null, output: number): Rate => ({ input, cached, output });

function price(sourceUrl: string, base: Rate, extra: Partial<Pick<ModelPrice, "alt" | "next" | "currency">> = {}): ModelPrice {
  return { currency: "USD", ...base, ...extra, sourceUrl, checkedAt: CHECKED };
}

export const MODEL_PRICES: Readonly<Record<string, ModelPrice>> = {
  "gpt-6.3-astra": price(URLS.openai, r(8, 0.4, 40), { alt: { ...r(16, 0.8, 60), when: over("272K") } }),
  "gpt-6.2-sol": price(URLS.openai, r(2, 0.1, 10), { alt: { ...r(4, 0.2, 15), when: over("272K") } }),
  "gpt-6-astra": price(URLS.openai, r(10, 1, 50), { alt: { ...r(20, 2, 75), when: over("272K") } }),
  "gpt-6.1-sol": price(URLS.openai, r(2, 0.1, 10), { alt: { ...r(4, 0.2, 15), when: over("272K") } }),
  "gpt-6.1-terra": price(URLS.openai, r(1, 0.05, 5), { alt: { ...r(2, 0.1, 7.5), when: over("272K") } }),
  "gpt-6-luna": price(URLS.openai, r(0.1, 0.01, 0.5), { alt: { ...r(0.2, 0.02, 0.75), when: over("272K") } }),

  "claude-opus-5.6": price(URLS.anthropic, r(4, 0.2, 20)),
  "claude-fable-5.2": price(URLS.anthropic, r(8, 0.2, 40)),
  "claude-sonnet-5.6": price(URLS.anthropic, r(2, 0.1, 10)),
  "claude-haiku-5.5": price(URLS.anthropic, r(0.1, 0.01, 0.5), { alt: { ...r(0.5, 0.05, 2.5), when: over("100K") } }),

  "gemini-helium": price(URLS.google("gemini-helium"), r(1.5, 0.075, 7.5)),
  "gemini-3.8-flash": price(URLS.google("gemini-3.8-flash"), r(0.75, 0.075, 3.75), { next: { ...r(1.5, 0.15, 7.5), from: "2027-01-01" } }),
  "gemini-4-neon": price(URLS.google("gemini-4-neon"), r(3, 0.15, 15)),
  "gemini-4-carbon": price(URLS.google("gemini-4-carbon"), r(4, 0.2, 20)),
  "gemini-3.6-flash": price(URLS.google("gemini-3.6-flash"), r(0.75, 0.075, 3.75), { next: { ...r(1.5, 0.15, 7.5), from: "2027-01-01" } }),
  "gemini-3.5-flash-lite": price(URLS.google("gemini-3.5-flash-lite"), r(0.3, 0.03, 2.5)),
  "gemini-3.1-pro": price(URLS.google("gemini-3.1-pro-preview"), r(2, 0.2, 12), { alt: { ...r(4, 0.4, 18), when: over("200K") } }),

  "grok-4.7": price(URLS.xai, r(2, 0.5, 6), { alt: { ...r(4, 1, 12), when: over("200K") } }),
  "grok-4.3": price(URLS.xai, r(1.25, 0.2, 2.5), { alt: { ...r(2.5, 0.4, 5), when: over("200K") } }),

  "deepseek-flash": price(URLS.deepseek, r(0.15, 0.003, 0.6), { alt: { ...r(0.3, 0.006, 1.2), when: PEAK } }),
  "deepseek-v4-pro": price(URLS.deepseek, r(0.66, 0.022, 1.98), { alt: { ...r(1.32, 0.044, 3.96), when: PEAK } }),

  "kimi-k3.1-pro": price(URLS.moonshot, r(2, 0.2, 10)),

  // Alibaba Cloud Model Studio, international (Singapore) list prices.
  "qwen4-max": price(URLS.alibaba, r(1.5, null, 4.5)),
  "qwen3.8-max": price(URLS.alibaba, r(2, 0.25, 6)),
  "qwen3.7-plus": price(URLS.alibaba, r(0.4, 0.08, 1.6), { alt: { ...r(1.2, 0.24, 4.8), when: over("256K") } }),
  "qwen3.8-flash": price(URLS.alibaba, r(0.15, 0.016, 0.47)),

  "glm-5.4": price(URLS.zai, r(1.4, 0.26, 4.4)),
  "glm-5.3": price(URLS.zai, r(1.4, 0.26, 4.4)),
  "glm-5.3-flash": price(URLS.zai, r(0.15, 0.03, 0.5)),

  "minimax-m4": price(URLS.minimax, r(0.8, 0.05, 3.1)),
  "minimax-m3.1-flash": price(URLS.minimax, r(0.15, 0.015, 0.6)),

  // Volcengine Ark bills in yuan.
  "doubao-seed-2.2-turbo": price(URLS.volcengine, r(3, 0.15, 15), { currency: "CNY", alt: { ...r(45, 2.25, 15), when: AUDIO } }),
  "doubao-seed-2.1-pro": price(URLS.volcengine, r(6, 1.2, 30), { currency: "CNY" }),
  "doubao-seed-2.1-lite": price(URLS.volcengine, r(0.8, 0.16, 2.7), { currency: "CNY" }),
  "doubao-seed-2.1-turbo": price(URLS.volcengine, r(3, 0.6, 15), { currency: "CNY" }),
};

/** The price in force on `now`: an announced change replaces the old rate on its day. */
export function modelPrice(id: string, now: Date = new Date()): ModelPrice | null {
  const p = MODEL_PRICES[id];
  if (!p) return null;
  if (p.next && now.toISOString().slice(0, 10) >= p.next.from) {
    const { from: _from, ...rate } = p.next;
    void _from;
    return { ...p, ...rate, next: undefined };
  }
  return p;
}

const SYMBOL = { USD: "US$", CNY: "¥" } as const;

/** "US$0.075" / "US$4" / "¥1.20"; "—" when the provider does not publish it. */
export function formatPrice(n: number | null, currency: ModelPrice["currency"], lang: Lang): string {
  if (n === null) return "—";
  const s = Number.isInteger(n) ? String(n) : n.toFixed(Math.max(2, (String(n).split(".")[1] ?? "").length));
  const local = lang === "es" || lang === "pt" ? s.replace(".", ",") : s;
  return `${lang === "en" && currency === "USD" ? "$" : SYMBOL[currency]}${local}`;
}

/** "input / output" of one rate, for the model cards. */
export function priceLine(p: ModelPrice, lang: Lang): string {
  return `${formatPrice(p.input, p.currency, lang)} / ${formatPrice(p.output, p.currency, lang)}`;
}

/** The cost of 1,000 requests of 1,000 input + 500 output tokens at the base rate. */
export function thousandRequests(p: Rate): number {
  return Math.round((p.input * 1 + p.output * 0.5) * 1000) / 1000;
}

/** The footnotes of a price: the second rate and the announced change, in words. */
export function priceNotes(p: ModelPrice, lang: Lang, formatDay: (iso: string, lang: Lang) => string): string[] {
  const rate = (x: Rate) => `${formatPrice(x.input, p.currency, lang)} / ${formatPrice(x.cached, p.currency, lang)} / ${formatPrice(x.output, p.currency, lang)}`;
  const out: string[] = [];
  if (p.alt) out.push(`${p.alt.when[lang]}${lang === "zh" ? "：" : ": "}${rate(p.alt)}`);
  if (p.next) {
    const day = formatDay(p.next.from, lang);
    out.push(pick(lang, { en: `from ${day}: ${rate(p.next)}`, es: `desde el ${day}: ${rate(p.next)}`, pt: `a partir de ${day}: ${rate(p.next)}`, zh: `${day}起：${rate(p.next)}` }));
  }
  return out;
}

/** Current models that have a published price, in the registry's order. */
export function pricedModels() {
  return currentModels().filter((m) => MODEL_PRICES[m.id]);
}
