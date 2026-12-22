// components/seo/ModelRegistryList.tsx
//
// "Current models" for one AI family, read from the verified model registry
// (lib/models.ts): what each model is for, its context window and limits, the
// capabilities Promptea relies on, how the provider recommends prompting it,
// and the date + source of the verification. Server-rendered, so the facts are
// in the HTML. Nothing is typed here: a registry update updates this section.

import Link from "next/link";
import { currentModels, modelSummary } from "@/lib/seo/facts";
import { modelPrice, priceLine } from "@/lib/modelPrices";
import { formatDay } from "@/lib/seo/dates";
import { pick, type TargetAI } from "@/lib/domain";
import type { Locale } from "@/lib/seo/site";

const yes = (lang: Locale, v: boolean) => (v ? pick(lang, { es: "sí", en: "yes", pt: "sim", zh: "是" }) : pick(lang, { es: "no", en: "no", pt: "não", zh: "否" }));

export default function ModelRegistryList({ target, lang }: { target: TargetAI; lang: Locale }) {
  const models = currentModels(target);
  if (models.length === 0) return null;

  return (
    <section aria-labelledby="current-models-title" className="mt-20 sm:mt-24">
      <h2 id="current-models-title" className="bm-h2" data-reveal>
        {pick(lang, {
          es: "Modelos vigentes que soporta Promptea",
          en: "Current models Promptea supports",
          pt: "Modelos atuais compatíveis com o Promptea",
          zh: "Promptea支持的当前模型",
        })}
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted" data-reveal>
        {pick(lang, {
          es: "Datos tomados de la documentación oficial de cada proveedor; cada ficha indica la fecha de su última verificación.",
          en: "Data taken from each provider’s official documentation; every entry shows the date it was last verified.",
          pt: "Dados retirados da documentação oficial de cada provedor; cada item mostra a data da última verificação.",
          zh: "数据来自各提供商的官方文档；每个条目都注明了最近一次核实的日期。",
        })}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2" data-reveal-stagger="0.06">
        {models.map((m) => {
          const s = modelSummary(m, lang);
          const price = modelPrice(m.id);
          return (
            <article key={s.id} className="md-reg surface flex min-w-0 flex-col gap-4 p-5 sm:p-6" data-bubbles-keepout>
              <header className="flex flex-wrap items-center gap-2">
                <h3 className="md-reg-name">{s.label}</h3>
                {s.default ? <span className="badge badge-accent">{pick(lang, { es: "por defecto", en: "default", pt: "padrão", zh: "默认" })}</span> : null}
                {s.status === "preview" ? <span className="badge badge-info">{pick(lang, { es: "preview", en: "preview", pt: "preview", zh: "预览版" })}</span> : null}
              </header>
              <p className="text-sm leading-relaxed text-ink-muted">{s.note}</p>
              <dl className="md-specs m-0 grid grid-cols-2 text-[13px]">
                <dt>{pick(lang, { es: "Contexto", en: "Context window", pt: "Janela de contexto", zh: "上下文窗口" })}</dt>
                <dd className="text-ink">{s.context} tokens</dd>
                <dt>{pick(lang, { es: "Salida máxima", en: "Max output", pt: "Saída máxima", zh: "最大输出" })}</dt>
                <dd className="text-ink">{s.maxOutput} tokens</dd>
                <dt>{pick(lang, { es: "Entrada / salida", en: "Input / output", pt: "Entrada / saída", zh: "输入 / 输出" })}</dt>
                <dd className="text-ink">
                  {s.inputs} / {s.outputs}
                </dd>
                {price ? (
                  <>
                    <dt>{pick(lang, { es: "Precio de la API (por millón)", en: "API price (per million)", pt: "Preço da API (por milhão)", zh: "API价格（每百万）" })}</dt>
                    <dd className="text-ink">
                      <Link href={`/${lang}/models/pricing`} className="bm-link">
                        {priceLine(price, lang)}
                      </Link>
                    </dd>
                  </>
                ) : null}
                <dt>{pick(lang, { es: "Latencia", en: "Latency", pt: "Latência", zh: "延迟" })}</dt>
                <dd className="text-ink">{s.latency}</dd>
                <dt>{pick(lang, { es: "Salida estructurada", en: "Structured output", pt: "Saída estruturada", zh: "结构化输出" })}</dt>
                <dd className="text-ink">{yes(lang, s.structuredOutput)}</dd>
                <dt>{pick(lang, {
                  es: "Herramientas / búsqueda nativa",
                  en: "Tool use / native search",
                  pt: "Uso de ferramentas / busca nativa",
                  zh: "工具调用 / 原生搜索",
                })}</dt>
                <dd className="text-ink">
                  {yes(lang, s.toolUse)} / {yes(lang, s.nativeSearch)}
                </dd>
              </dl>
              {s.promptGuidance ? (
                <p className="md-guidance text-[13px] leading-relaxed text-ink-muted">
                  <strong className="font-medium text-ink">{pick(lang, { es: "Cómo promptearlo: ", en: "How to prompt it: ", pt: "Como escrever o prompt: ", zh: "提示词写法：" })}</strong>
                  {s.promptGuidance}
                </p>
              ) : null}
              <p className="mt-auto text-xs text-ink-faint">
                {pick(lang, { es: "Verificado el ", en: "Verified on ", pt: "Verificado em ", zh: "核实于" })}
                {formatDay(s.verifiedAt, lang)} ·{" "}
                <a href={s.sourceUrl} rel="noreferrer noopener" target="_blank" className="bm-link">
                  {pick(lang, { es: "fuente oficial", en: "official source", pt: "fonte oficial", zh: "官方来源" })}
                </a>
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
