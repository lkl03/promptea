// v1.8.1 — the redesigned home page, the unified header and /how-it-works.
// These are contract tests: structure that the redesign promised and that a
// later edit could silently undo (one header for every page, strings in the
// dictionaries, button hierarchy, the SEO content kept on its own page).

import { describe, expect, test } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { storyLabel } from "@/components/home/LatestDaily";
import { HANDOFF_PROMPT_MAX, HOME_PROMPT_MAX, stashPromptForAnalyzer } from "@/components/home/HomePromptBox";
import { NAV_LINKS } from "@/components/TopBar";
import { HANDOFF_KEY } from "@/lib/matcher/handoff";
import { homeAboutDoc, howItWorksDoc } from "@/lib/seo/content/sitePages";
import { CORE_PAGES, allStaticSeoUrls } from "@/lib/seo/registry";
import { LOCALES } from "@/lib/seo/site";
import { SCORE_DIMENSIONS } from "@/lib/seo/facts";

const root = process.cwd();
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");
const dict = (lang: string) => JSON.parse(read("app", "[lang]", "dictionaries", `${lang}.json`));

describe("one navigation for every page", () => {
  // v2.0.0 (third pass): the navigation is the icon sidebar (components/SideNav.tsx) plus the
  // top row with the language pill. The navbar pill (components/TopBar.tsx) is retired: the
  // file stays (NAV_LINKS and the dictionary type still come from it) but nothing renders it.
  const sideNav = read("components", "SideNav.tsx");
  const home = read("app", "[lang]", "page.tsx");
  const layout = read("app", "[lang]", "layout.tsx");

  test("the layout renders the sidebar once, on every page, and the home renders no controls of its own", () => {
    expect(sideNav).not.toMatch(/return null/);
    expect(layout.match(/<SideNav\s/g)).toHaveLength(1);
    expect(layout).not.toMatch(/<TopBar /);
    expect(home).not.toMatch(/LanguageSwitcher|ThemeToggle/);
  });

  test("the navigation carries the five resources the home used to list loose, plus the tools", () => {
    const keys = NAV_LINKS.map((l) => l.key);
    for (const k of ["prompts", "guides", "models", "glossary", "library"]) expect(keys).toContain(k);
    for (const k of ["analyzer", "bestAi", "daily", "benchmarks"]) expect(keys).toContain(k);
    expect(new Set(NAV_LINKS.map((l) => l.path)).size).toBe(NAV_LINKS.length);
    // The sidebar draws them from the same registry as NAV_LINKS.
    expect(sideNav).toMatch(/const items = linkFunctions\(\);/);
  });

  test("labels come from the dictionaries (every locale), never from the component", () => {
    for (const lang of LOCALES) {
      const nav = dict(lang).nav;
      for (const l of NAV_LINKS) expect(nav[l.key], `${lang}.nav.${l.key}`).toBeTruthy();
      for (const k of ["main", "home", "menu", "closeMenu", "language", "madeBy"]) expect(nav[k], `${lang}.nav.${k}`).toBeTruthy();
      expect(nav.madeBy).toContain("{studio}");
    }
    expect(sideNav).not.toMatch(/label: \{ es:/);
    expect(sideNav).not.toMatch(/lang === "es" \?/);
  });

  test("the drawer and the Resources group are accessible disclosures", () => {
    expect(sideNav).toMatch(/aria-expanded=\{drawer\}/);
    expect(sideNav).toMatch(/aria-controls="sn-aside"/);
    expect(sideNav).toMatch(/e\.key !== "Escape"/);
    expect(sideNav).toMatch(/aria-expanded=\{resources\}/);
    expect(sideNav).toMatch(/hidden=\{!resources\}/);
  });

  test("the language is a pill in the top row, and the rail ends with X and the studio's credit", () => {
    expect(sideNav).toMatch(/<div className="site-lang">\s*<LanguageSwitcher lang=\{lang\} label=\{dict\.language\} variant="menu" \/>/);
    expect(sideNav).not.toMatch(/sn-lang/);
    expect(sideNav).toMatch(/href=\{xUrl\}/);
    expect(sideNav).toMatch(/href="https:\/\/eterlab\.co"/);
    expect(layout).toMatch(/xUrl=\{getXLinks\(\)\.url\}/);
  });
});

describe("home page structure", () => {
  const file = read("app", "[lang]", "page.tsx");
  // The component only: the header comment explains what was removed, and names it.
  const home = file.slice(file.indexOf("export default async function"));

  test("the long blocks left the home: no about section, no video, no tool cards", () => {
    expect(home).not.toMatch(/HomeAbout|ShowcaseVideo|HubCards/);
    expect(existsSync(join(root, "components", "home", "HubCards.tsx"))).toBe(false);
    expect(existsSync(join(root, "components", "home", "HomeAbout.tsx"))).toBe(false);
  });

  // v2.0.0: the home is the hub. The logo (the only <h1>) sits inside <Hub>, with
  // one bubble per function; under it the analyzer's quick entry, the link to How
  // it works, the news marquee and the newsletter. The v1.8 blocks left the page
  // (their components stay, used elsewhere or kept for later).
  // Fourth pass: the invitation to How it works is one centred line between the strip and the hub.
  test("reading order: marquee, the way to how it works, logo inside the hub, the prompt bar, newsletter", () => {
    const order = ["<NewsMarquee", "/how-it-works`", "<Hub ", "<h1", "</Hub>", "<HomePromptBox", "<SubscribeForm"];
    const at = order.map((m) => home.indexOf(m));
    expect(at.every((i) => i > 0), JSON.stringify(at)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  test("the v1.x blocks left the home: no latest stories, benchmarks teaser, Agent-Ready feature or X feed", () => {
    for (const gone of ["<LatestDaily", "<BenchmarksTeaser", "<AgentReadyFeature", "<XFeed", "<aside", "getBenchmarks("]) expect(home).not.toContain(gone);
    // The files stay: they are not deleted with the section that used them.
    for (const f of ["LatestDaily.tsx", "BenchmarksTeaser.tsx", "AgentReadyFeature.tsx"]) expect(existsSync(join(root, "components", "home", f)), f).toBe(true);
  });

  test("the hub lists every function from lib/functions.ts, as links in a labelled nav", () => {
    const hub = read("components", "home", "hub", "Hub.tsx");
    expect(hub).toMatch(/hubDots\(FUNCTIONS\)/);
    expect(hub).toMatch(/<nav aria-label=\{dict\.aria\}/);
    expect(hub).toMatch(/<Link href=\{functionHref\(lang, f\)\}/);
    // Resources is a disclosure whose children are always in the HTML.
    const group = read("components", "home", "hub", "HubGroup.tsx");
    expect(group).toMatch(/aria-expanded=\{expanded\}/);
    expect(group).toMatch(/aria-controls=\{listId\}/);
    expect(group).toMatch(/e\.key !== "Escape"/);
    expect(group).not.toMatch(/hidden=\{/);
  });

  test("exactly one <h1>, and it still says what Promptea is", () => {
    expect(home.match(/<h1/g)).toHaveLength(1);
    // Chinese writes the dash full width and without spaces ("Promptea——…").
    for (const lang of LOCALES) expect(homeAboutDoc(lang).h1).toMatch(/^Promptea(?: — |——)/);
  });

  test("the home still renders statically (no searchParams, short revalidation)", () => {
    expect(file).toMatch(/export const revalidate = 300/);
    expect(file.replace(/^\s*\/\/.*$/gm, "")).not.toMatch(/searchParams/);
  });
});

describe("prompt box", () => {
  test("its explanation says what you get, in both languages, without overpromising", () => {
    const en = dict("en").hub.promptBox.explain as string;
    const es = dict("es").hub.promptBox.explain as string;
    expect(en).toMatch(/0–100/);
    expect(en).toMatch(/six criteria/);
    expect(en).toMatch(/optimized/);
    expect(en).toMatch(/no account/i);
    expect(es).toMatch(/0 a 100/);
    expect(es).toMatch(/seis criterios/);
    expect(es).toMatch(/sin cuenta/i);
    // "six criteria" is a fact of the engine, not copy.
    expect(SCORE_DIMENSIONS).toHaveLength(6);
  });

  test("the prompt is handed to the analyzer through sessionStorage, not the URL", () => {
    const store = new Map<string, string>();
    const ok = stashPromptForAnalyzer("Write a haiku about rain", { setItem: (k, v) => void store.set(k, v) });
    expect(ok).toBe(true);
    expect(JSON.parse(store.get(HANDOFF_KEY)!)).toEqual({ prompt: "Write a haiku about rain" });
    const src = read("components", "home", "HomePromptBox.tsx");
    expect(src).toMatch(/analyzer\?handoff=1/);
  });

  test("long prompts are capped at the analyzer's limit; blocked storage falls back", () => {
    const store = new Map<string, string>();
    stashPromptForAnalyzer("x".repeat(HANDOFF_PROMPT_MAX + 500), { setItem: (k, v) => void store.set(k, v) });
    expect(JSON.parse(store.get(HANDOFF_KEY)!).prompt).toHaveLength(HANDOFF_PROMPT_MAX);
    expect(stashPromptForAnalyzer("hi", null)).toBe(false);
    expect(
      stashPromptForAnalyzer("hi", {
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      })
    ).toBe(false);
    expect(HOME_PROMPT_MAX).toBeLessThan(HANDOFF_PROMPT_MAX);
  });
});

describe("Latest in AI Daily", () => {
  const cats = { other: "Other", digest: "Digest", business: "Business" };
  const eds = { daily: "Daily", "daily-morning": "Morning", "weekly-recap": "Week in review", "week-ahead": "Week ahead" };

  test("weekly editions are labelled by edition, never 'Other' / 'Digest'", () => {
    expect(storyLabel({ category: "other", edition: "week-ahead" }, cats, eds)).toBe("Week ahead");
    expect(storyLabel({ category: "digest", edition: "weekly-recap" }, cats, eds)).toBe("Week in review");
  });

  test("daily stories keep their topic", () => {
    expect(storyLabel({ category: "business", edition: "daily" }, cats, eds)).toBe("Business");
    expect(storyLabel({ category: "business", edition: "daily-morning" }, cats, eds)).toBe("Business");
  });

  test("both dictionaries name both weekly editions", () => {
    for (const lang of LOCALES) {
      const e = dict(lang).blog.edition;
      expect(e["week-ahead"]).toBeTruthy();
      expect(e["weekly-recap"]).toBeTruthy();
    }
  });

  test("button hierarchy: 'See all stories' is primary, 'Weekly digest' is ghost", () => {
    const src = read("components", "home", "LatestDaily.tsx");
    expect(src).toMatch(/href=\{`\/\$\{lang\}\/blog`\} className="btn btn-primary[^"]*">\s*\{dict\.all\}/);
    expect(src).toMatch(/href=\{`\/\$\{lang\}\/blog\/weekly`\} className="btn btn-ghost[^"]*">\s*\{dict\.weekly\}/);
  });

  test("the top story is not laid out beside the list (no stretched, half-empty card)", () => {
    const src = read("components", "home", "LatestDaily.tsx");
    expect(src).not.toMatch(/lg:grid-cols-\[minmax\(0,1\.15fr\)/);
  });
});

// v1.8.7: the X feed card (Promptea's own feed) is tested in lib/__tests__/xfeed.test.ts.

describe("news marquee on the home page", () => {
  const file = read("app", "[lang]", "page.tsx");
  const home = file.slice(file.indexOf("export default async function"));

  test("it sits above the hub, in the header row, fed by the same query as AI Daily", () => {
    expect(home).toMatch(/<NewsMarquee /);
    // v2.0.0 (second pass): the strip moved up, into the header's row, before the hub.
    expect(home).toMatch(/<div className="home-top">\s*<NewsMarquee /);
    expect(home.indexOf("<NewsMarquee ")).toBeLessThan(home.indexOf("<Hub "));
    expect(file).toMatch(/selectMarqueeItems\(articles, new Date\(\)\)/);
    // v1.9.1 hotfix: from the cached rows shared with the AI Daily index.
    expect(file.match(/loadPublishedCards\(/g)).toHaveLength(1);
    expect(file).not.toMatch(/listAllPublishedArticles\(/);
  });

  test("it renders nothing when no story qualifies (no empty strip)", () => {
    expect(home).toMatch(/marquee\.length > 0 \?/);
  });

  test("its strings exist in both dictionaries", () => {
    for (const lang of LOCALES) {
      const h = dict(lang).hub;
      for (const k of ["marqueeLabel", "marqueeAll", "marqueeAllAria"]) expect(h[k], `${lang}.hub.${k}`).toBeTruthy();
    }
  });
});

describe("/how-it-works keeps the SEO content that left the home", () => {
  test("it is a registered page with a markdown twin, in both locales", () => {
    expect(CORE_PAGES.some((p) => p.id === "how-it-works" && p.markdown)).toBe(true);
    const urls = allStaticSeoUrls().map((u) => u.path);
    for (const lang of LOCALES) expect(urls).toContain(`/${lang}/how-it-works`);
    // lib/seo/mdResolve.ts is server-only: check its source.
    const md = read("lib", "seo", "mdResolve.ts");
    expect(md).toMatch(/\["how-it-works"\],/);
    expect(md).toMatch(/kind === "how-it-works"/);
    expect(existsSync(join(root, "app", "[lang]", "how-it-works", "page.tsx"))).toBe(true);
  });

  test("it carries the six scoring criteria, the steps and the FAQ", () => {
    for (const lang of LOCALES) {
      const doc = howItWorksDoc(lang);
      const text = JSON.stringify(doc);
      for (const d of SCORE_DIMENSIONS) expect(text).toContain(d.label[lang]);
      expect(doc.steps?.steps.length).toBeGreaterThanOrEqual(3);
      expect(doc.faq.length).toBeGreaterThanOrEqual(5);
      expect(doc.title.length + " · Promptea".length).toBeLessThanOrEqual(65);
      expect(doc.description.length).toBeLessThanOrEqual(175);
    }
  });

  test("the home document is the short one and links to it", () => {
    for (const lang of LOCALES) {
      const doc = homeAboutDoc(lang);
      expect(doc.faq).toEqual([]);
      expect(doc.steps).toBeUndefined();
      expect(JSON.stringify(doc)).toContain(`/${lang}/how-it-works`);
    }
  });

  test("the page renders the video and the document", () => {
    const page = read("app", "[lang]", "how-it-works", "page.tsx");
    expect(page).toMatch(/<ShowcaseVideo /);
    expect(page).toMatch(/<DocSections /);
    expect(page).toMatch(/kind: "how-it-works"/);
  });

  test("the home links to it", () => {
    expect(read("app", "[lang]", "page.tsx")).toMatch(/href=\{`\/\$\{l\}\/how-it-works`\}/);
  });
});
