// app/[lang]/landing/[slug]/page.tsx
import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { hasLocale } from "../../dictionaries";
import { getLanding, landings } from "@/lib/seo/content/landings";
import { buildPrefillHref } from "@/lib/seo/prefill";
import { pageMetadata } from "@/lib/seo/metadata";
import { markdownPathOf } from "@/lib/seo/registry";
import { CONTENT_UPDATED } from "@/lib/seo/dates";
import { pick, LANGS, toLang } from "@/lib/domain";
import ResourceHero from "@/components/prompts/ResourceHero";
import FaqList from "@/components/prompts/FaqList";

type Params = { lang: string; slug: string };

export async function generateStaticParams() {
  return landings.flatMap((l) => LANGS.map((lang) => ({ lang, slug: l.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const l = toLang(lang);
  const page = getLanding(slug);
  if (!page) return {};

  const path = `/${l}/landing/${slug}`;
  return pageMetadata({
    lang: l,
    path,
    title: page.title[l],
    description: page.description[l],
    markdownPath: markdownPathOf(path),
    modifiedTime: CONTENT_UPDATED.landings,
  });
}

export default async function LandingPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();

  const page = getLanding(slug);
  if (!page) notFound();

  const l = toLang(lang);

  const ctaHref = page.prefill
    ? buildPrefillHref({
        lang: l,
        prompt: "",
        purpose: page.prefill.purpose,
        target: page.prefill.target,
      })
    : `/${l}/analyzer`;

  const [lede, ...moreIntro] = page.intro[l];
  /** Score colours carry meaning (as in the analyzer): low, middling, good. */
  const scoreBadge = (n: number) =>
    n >= 75
      ? "badge badge-success"
      : n >= 50
        ? "badge badge-warning"
        : "badge badge-danger";
  const scoreWord = pick(l, {
    es: "puntaje",
    en: "score",
    pt: "pontuação",
    zh: "评分",
  });

  return (
    <main className="rs-page" data-width="read">
      <JsonLd
        data={registryPageGraph(l, `/${l}/landing/${slug}`, {
          aboutSoftware: true,
          faq: page.faq?.map((x) => ({ q: x.q[l], a: x.a[l] })),
        })}
      />
      <ResourceHero
        lang={l}
        align="center"
        crumbs={[{ label: page.h1[l] }]}
        title={page.h1[l]}
        lede={lede}
      >
        <div className="rs-actions">
          <Link href={ctaHref} className="btn btn-primary h-11 px-6">
            {page.ctaLabel[l]}
          </Link>
          <Link href={`/${l}/analyzer`} className="btn btn-ghost h-11 px-5">
            {pick(l, {
              es: "Ver el analizador",
              en: "Open the analyzer",
              pt: "Abrir o analisador",
              zh: "打开分析器",
            })}
          </Link>
        </div>
      </ResourceHero>

      {/* The rest of the intro sits beside the benefits, not in the centred hero (long centred text reads badly). */}
      <section
        aria-labelledby="get-title"
        className={`surface surface-dense rs-intro${moreIntro.length ? "" : " rs-get"}`}
        data-reveal=""
        data-bubbles-keepout=""
      >
        {moreIntro.length ? (
          <div>
            {moreIntro.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        ) : null}
        <div>
          <h2 id="get-title" className="rs-intro-title">
            {pick(l, {
              es: "Qué obtenés",
              en: "What you get",
              pt: "O que você recebe",
              zh: "你将获得",
            })}
          </h2>
          <ul className="rs-checks">
            {page.bullets[l].map((b) => (
              <li key={b}>
                <svg
                  className="rs-check"
                  viewBox="0 0 16 16"
                  width="16"
                  height="16"
                  aria-hidden="true"
                >
                  <path
                    d="M3.5 8.5l3 3 6-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {page.examples && page.examples.length > 0 ? (
        <section className="rs-section" aria-labelledby="examples-title">
          <div className="rs-section-head">
            <h2 id="examples-title" className="rs-h2">
              {pick(l, {
                es: "Ejemplos antes → después",
                en: "Before → after examples",
                pt: "Exemplos antes → depois",
                zh: "优化前 → 优化后示例",
              })}
            </h2>
            <p className="rs-section-note">
              {pick(l, {
                es: "Los puntajes son los que da el analizador a cada prompt, tal cual: probá cualquiera y vas a obtener el mismo número.",
                en: "The scores are exactly what the analyzer returns for each prompt: try any of them and you will get the same number.",
                pt: "As pontuações são exatamente as que o analisador dá a cada prompt: teste qualquer um e você vai obter o mesmo número.",
                zh: "这些评分就是分析器对每条提示词给出的原始结果：任选一条去试，你会得到相同的分数。",
              })}
            </p>
          </div>
          <div className="rs-template-grid rs-examples">
            {page.examples.map((ex, idx) => {
              const sc = ex.score[l];
              const tryLabel = pick(l, {
                es: "Analizar el prompt de antes",
                en: "Analyze the before prompt",
                pt: "Analisar o prompt de antes",
                zh: "分析优化前的提示词",
              });
              const beforeWord = pick(l, {
                es: "Antes",
                en: "Before",
                pt: "Antes",
                zh: "优化前",
              });
              const afterWord = pick(l, {
                es: "Después",
                en: "After",
                pt: "Depois",
                zh: "优化后",
              });
              return (
                <article
                  key={ex.id}
                  className="surface rs-template"
                  data-reveal=""
                >
                  <div className="rs-template-head">
                    <span className="rs-template-num" aria-hidden="true">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h3 id={`example-${ex.id}`} className="rs-template-title">
                      {ex.title[l]}
                    </h3>
                  </div>
                  <div className="rs-compare">
                    <div className="rs-compare-side">
                      <div className="rs-compare-label">
                        <span>{beforeWord}</span>
                        <span className={scoreBadge(sc.before)}>
                          {scoreWord} {sc.before}/100
                        </span>
                      </div>
                      <pre
                        tabIndex={0}
                        role="group"
                        aria-label={`${ex.title[l]} — ${pick(l, { es: "antes", en: "before", pt: "antes", zh: "优化前" })}`}
                        data-lenis-prevent=""
                        className="rs-prompt whitespace-pre-wrap break-words [overflow-wrap:anywhere] max-h-64 overflow-auto"
                      >
                        {ex.before[l]}
                      </pre>
                    </div>
                    <div className="rs-compare-side">
                      <div className="rs-compare-label">
                        <span>{afterWord}</span>
                        <span className={scoreBadge(sc.after)}>
                          {scoreWord} {sc.after}/100
                        </span>
                      </div>
                      <pre
                        tabIndex={0}
                        role="group"
                        aria-label={`${ex.title[l]} — ${pick(l, { es: "después", en: "after", pt: "depois", zh: "优化后" })}`}
                        data-lenis-prevent=""
                        className="rs-prompt whitespace-pre-wrap break-words [overflow-wrap:anywhere] max-h-64 overflow-auto"
                      >
                        {ex.after[l]}
                      </pre>
                    </div>
                  </div>
                  <p className="rs-why">{ex.why[l]}</p>
                  <div className="rs-template-foot">
                    <Link
                      href={buildPrefillHref({
                        lang: l,
                        prompt: ex.before[l],
                        purpose: ex.purpose,
                        target: ex.target,
                      })}
                      className="btn btn-ghost h-9 px-4"
                      aria-label={`${tryLabel}: ${ex.title[l]}`}
                    >
                      {tryLabel}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {page.faq && page.faq.length > 0 ? (
        <FaqList
          lang={l}
          items={page.faq.map((x) => ({ q: x.q[l], a: x.a[l] }))}
        />
      ) : null}

      <section aria-labelledby="related-title" className="rs-section">
        <h2 id="related-title" className="rs-h2">
          {pick(l, {
            es: "Recursos relacionados",
            en: "Related resources",
            pt: "Recursos relacionados",
            zh: "相关资源",
          })}
        </h2>
        <ul className="rs-chips">
          {page.internalLinks.map((link) => (
            <li key={link.label[l]}>
              <Link href={link.href(l)} className="pill">
                {link.label[l]}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
