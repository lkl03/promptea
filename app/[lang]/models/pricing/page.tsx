// app/[lang]/models/pricing/page.tsx — v2.1.2: what each current model costs
// through its API, side by side. The numbers come from lib/modelPrices.ts (each
// with its official page and the day it was read); the words, from
// lib/seo/content/pricingPage.ts, shared with the markdown twin.
import { Fragment } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { hasLocale } from "../../dictionaries";
import JsonLd from "@/components/seo/JsonLd";
import PageMeta from "@/components/seo/PageMeta";
import FaqList from "@/components/prompts/FaqList";
import ResourceHero from "@/components/prompts/ResourceHero";
import { Arrow } from "@/components/prompts/ResourceLinks";
import { RS } from "@/components/prompts/copy";
import { LANGS, pick, toLang } from "@/lib/domain";
import { formatPrice, modelPrice, priceNotes, pricedModels, thousandRequests } from "@/lib/modelPrices";
import { PRICING, PRICING_SLUG } from "@/lib/seo/content/pricingPage";
import { formatDay, pricesCheckedAt } from "@/lib/seo/dates";
import { TARGET_LABEL, currentModelsByTarget } from "@/lib/seo/facts";
import { pageMetadata } from "@/lib/seo/metadata";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import { markdownPathOf } from "@/lib/seo/registry";

/** A dated price change (Gemini Flash, 2027-01-01) shows up the day it starts. */
export const revalidate = 21600;

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const l = toLang((await params).lang);
  const path = `/${l}/models/${PRICING_SLUG}`;
  return pageMetadata({
    lang: l,
    path,
    title: PRICING.metaTitle[l],
    description: PRICING.description[l],
    markdownPath: markdownPathOf(path),
    modifiedTime: pricesCheckedAt(),
  });
}

export default async function ModelPricingPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);
  const path = `/${l}/models/${PRICING_SLUG}`;
  const priced = new Set(pricedModels().map((m) => m.id));
  const groups = currentModelsByTarget()
    .map((g) => ({ ...g, models: g.models.filter((m) => priced.has(m.id)) }))
    .filter((g) => g.models.length > 0);
  const faq = PRICING.faq.map((f) => ({ q: f.q[l], a: f.a[l] }));
  const modelsCrumb = pick(l, RS.models);

  return (
    <main className="rs-page">
      <JsonLd
        data={registryPageGraph(l, path, {
          parent: { name: modelsCrumb, path: `/${l}/models` },
          items: groups.map((g) => ({ name: TARGET_LABEL[g.target], path: `/${l}/models/${g.target}` })),
          faq,
        })}
      />
      <ResourceHero lang={l} crumbs={[{ label: modelsCrumb, href: `/${l}/models` }, { label: PRICING.crumb[l] }]} title={PRICING.h1[l]} lede={PRICING.description[l]}>
        <PageMeta lang={l} updated={pricesCheckedAt()} markdownPath={markdownPathOf(path)} />
      </ResourceHero>

      <section className="rs-section" aria-labelledby="price-table">
        <h2 id="price-table" className="rs-h2">
          {PRICING.tableTitle[l]}
        </h2>
        <div className="bm-table-wrap mp-wrap" data-lenis-prevent="" tabIndex={0} role="group" aria-labelledby="price-table">
          <table className="bm-table mp-table">
            <thead className="bm-thead">
              <tr>
                <th scope="col" className="bm-sticky-col">{PRICING.cols.model[l]}</th>
                <th scope="col">{PRICING.cols.input[l]}</th>
                <th scope="col">{PRICING.cols.cached[l]}</th>
                <th scope="col">{PRICING.cols.output[l]}</th>
                <th scope="col">{PRICING.cols.sample[l]}</th>
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.target}>
                <tr className="mp-family">
                  <th scope="rowgroup" colSpan={5}>
                    <Link href={`/${l}/models/${g.target}`} className="mp-family-link">
                      {TARGET_LABEL[g.target]}
                    </Link>
                  </th>
                </tr>
                {g.models.map((m) => {
                  const p = modelPrice(m.id)!;
                  const notes = priceNotes(p, l, formatDay);
                  return (
                    <Fragment key={m.id}>
                      <tr data-notes={notes.length ? "" : undefined}>
                        <th scope="row" className="bm-sticky-col">
                          <a href={p.sourceUrl} target="_blank" rel="noreferrer noopener" className="mp-model" title={PRICING.source[l]}>
                            {m.label}
                          </a>
                        </th>
                        <td>{formatPrice(p.input, p.currency, l)}</td>
                        <td>{formatPrice(p.cached, p.currency, l)}</td>
                        <td>{formatPrice(p.output, p.currency, l)}</td>
                        <td className="mp-sample">{formatPrice(thousandRequests(p), p.currency, l)}</td>
                      </tr>
                      {notes.map((n) => (
                        <tr key={n} className="mp-note">
                          <td colSpan={5}>
                            <span>{n}</span>
                          </td>
                        </tr>
                      ))}
                    </Fragment>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
        <p className="mp-foot">{PRICING.tableNote[l]}</p>
        <p className="mp-foot">{PRICING.perplexity[l]}</p>
      </section>

      <section className="rs-section" aria-labelledby="price-how">
        <h2 id="price-how" className="rs-h2">
          {PRICING.howTitle[l]}
        </h2>
        <ul className="surface surface-dense mp-how" data-bubbles-keepout="">
          {PRICING.how[l].map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <FaqList lang={l} items={faq} />

      <section className="rs-section" aria-labelledby="price-next">
        <h2 id="price-next" className="rs-h2">
          {PRICING.next.title[l]}
        </h2>
        <ul className="rs-explore">
          {PRICING.next.links.map((x) => (
            <li key={x.path}>
              <Link href={`/${l}${x.path}`} className="surface-soft rs-explore-link">
                <span className="rs-explore-label">
                  {x.label[l]}
                  <Arrow />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
