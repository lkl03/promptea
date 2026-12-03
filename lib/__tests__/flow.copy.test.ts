// v2.0.0 (Flujo v2) — the new UI copy of /flow and the Library's Flows tab
// (lib/flow/copy.ts): the four languages have the same keys, the same
// {placeholders}, nothing empty; es uses voseo; the core promise is kept.

import { describe, expect, test } from "vitest";
import { LANGS } from "@/lib/domain";
import { FLOW_UI_COPY, LIBRARY_FLOWS_COPY } from "@/lib/flow/copy";
import { flowFaq, flowPageCopy } from "@/lib/seo/content/flowContent";

const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe.each([
  ["flow UI", FLOW_UI_COPY],
  ["library flows", LIBRARY_FLOWS_COPY],
] as const)("%s copy", (_name, table) => {
  const en = table.en as Record<string, string>;
  test.each(LANGS)("%s: same keys and placeholders as en, nothing empty", (lang) => {
    const t = table[lang] as Record<string, string>;
    expect(Object.keys(t).sort()).toEqual(Object.keys(en).sort());
    for (const [k, v] of Object.entries(t)) {
      expect(typeof v).toBe("string");
      expect(v.trim().length, `${lang}.${k}`).toBeGreaterThan(0);
      expect(slots(v), `${lang}.${k}`).toEqual(slots(en[k]!));
    }
  });
});

test("es speaks voseo, zh uses full-width punctuation", () => {
  const es = Object.values(FLOW_UI_COPY.es).join(" ");
  expect(es).toMatch(/\b(Editalo|Probá|escribí|Arrastrá|Contá|pegá)\b/);
  expect(es).not.toMatch(/\b(Edítalo|Prueba de nuevo|escribe tu)\b/);
  for (const v of Object.values(FLOW_UI_COPY.zh)) expect(v).not.toMatch(/[\u4e00-\u9fff][,:;!?]/);
});

test("the core promise is in every language", () => {
  for (const lang of LANGS) {
    expect(FLOW_UI_COPY[lang].promise.length).toBeGreaterThan(10);
    expect(FLOW_UI_COPY[lang].exportLead).toBe(FLOW_UI_COPY[lang].promise);
  }
});

test("page explainer and FAQ: 4 targets, 5 answers in every language", () => {
  for (const lang of LANGS) {
    const page = flowPageCopy(lang);
    expect(page.targets.map((t) => t.name)).toEqual(["Markdown", "Claude Code", "Codex", "Orca"]);
    expect(flowFaq(lang)).toHaveLength(5);
    for (const v of [page.exportsTitle, page.exportsLead, page.gatesTitle, page.gatesText, page.exampleTitle, page.exampleLead, page.exampleOpen, page.faqTitle]) expect(v.length).toBeGreaterThan(0);
  }
});
