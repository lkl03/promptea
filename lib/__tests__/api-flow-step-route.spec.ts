// v2.0.0 (Flujo v2) — POST /api/flow/step (regenerate / split one step, and
// the free "route" action) and GET /api/flow/example. No key in this suite:
// a browser split gets the deterministic pair (no_ai), never an error.

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { createMemoryBudgetStore, setBudgetStore } from "@/lib/ai/budget";
import { FLOW_ROUTE_RATE_LIMIT, FLOW_STEP_RATE_LIMIT, POST } from "@/app/api/flow/step/route";
import { GET as getExample } from "@/app/api/flow/example/route";
import { FLOW_EXAMPLE_IDS } from "@/lib/flow/examples";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0 Safari/537.36";
let ip = 0;

function req(body: unknown, headers: Record<string, string> = {}, opts: { sameIp?: string } = {}) {
  return new NextRequest("https://www.promptea.me/api/flow/step", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      host: "www.promptea.me",
      origin: "https://www.promptea.me",
      "user-agent": CHROME,
      "x-forwarded-for": opts.sameIp ?? `10.1.0.${++ip}`,
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const STEPS = [
  { title: "Outline", goal: "Plan the guide.", output: "An outline.", dependsOn: [] },
  { title: "Draft", goal: "Write it.", output: "A draft.", dependsOn: [1] },
  { title: "Examples", goal: "Add examples.", output: "Examples.", dependsOn: [1] },
];
const SPLIT = {
  action: "split",
  lang: "en",
  task: "Write a customer guide on how to migrate their online store",
  stepId: 2,
  steps: STEPS,
  prompt: "Write the full draft of the guide from this outline:\n[Output of step 1]",
  checks: ["Covers every section", "Plain language"],
};

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  setBudgetStore(createMemoryBudgetStore());
});
afterEach(() => {
  vi.unstubAllEnvs();
  setBudgetStore(undefined);
});

describe("/api/flow/step", () => {
  test("split without a key: the deterministic pair, routed", async () => {
    const res = await POST(req(SPLIT));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const data = await res.json();
    expect(data.action).toBe("split");
    expect(data.source).toBe("basic");
    expect(data.notice).toBe("no_ai");
    expect(data.steps).toHaveLength(2);
    for (const s of data.steps) expect(s.route.productLabel.length).toBeGreaterThan(0);
    expect(data.steps[1].prompt).toContain("[Output of step 2]");
  });

  test("regenerate without a key: no steps, a notice", async () => {
    const data = await (await POST(req({ ...SPLIT, action: "regenerate" }))).json();
    expect(data.steps).toEqual([]);
    expect(data.notice).toBe("no_ai");
  });

  test("x-ui-lang decides the language when the body has none", async () => {
    const { lang: _lang, ...body } = SPLIT;
    void _lang;
    const data = await (await POST(req({ ...body, prompt: "Escribí el borrador completo a partir de este esquema:\n[Resultado del paso 1]" }, { "x-ui-lang": "es" }))).json();
    expect(data.steps[1].prompt).toContain("[Resultado del paso 2]");
  });

  test("415 / 400 / 413 / 403", async () => {
    expect((await POST(req("x", { "content-type": "text/plain" }))).status).toBe(415);
    expect((await POST(req("{nope"))).status).toBe(400);
    expect((await POST(req({ ...SPLIT, stepId: 9 }))).status).toBe(400);
    expect((await POST(req({ ...SPLIT, stepId: 4 }))).status).toBe(400);
    expect((await POST(req({ ...SPLIT, steps: STEPS.slice(0, 1) }))).status).toBe(400);
    expect((await POST(req({ ...SPLIT, prompt: "short" }))).status).toBe(400);
    expect((await POST(req({ ...SPLIT, note: "x".repeat(301) }))).status).toBe(400);
    expect((await POST(req(SPLIT, { "content-length": String(64 * 1024) }))).status).toBe(413);
    expect((await POST(req(SPLIT, { origin: "https://evil.example" }))).status).toBe(403);
  });

  test("a bot gets the basic split", async () => {
    const data = await (await POST(req(SPLIT, { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" }))).json();
    expect(data.source).toBe("basic");
    expect(data.steps).toHaveLength(2);
  });

  test(`rate limit: ${FLOW_STEP_RATE_LIMIT.limit} rewrites a minute per client`, async () => {
    const statuses = [];
    for (let i = 0; i <= FLOW_STEP_RATE_LIMIT.limit; i++) statuses.push((await POST(req(SPLIT, {}, { sameIp: "10.8.8.8" }))).status);
    expect(statuses.slice(0, FLOW_STEP_RATE_LIMIT.limit).every((s) => s === 200)).toBe(true);
    expect(statuses[FLOW_STEP_RATE_LIMIT.limit]).toBe(429);
  });

  test("route: fresh routes by key, its own limit", async () => {
    const body = { action: "route", lang: "en", task: SPLIT.task, steps: [{ key: "s2", title: "Write code", goal: "Implement the API", prompt: "Implement the REST endpoint in TypeScript with tests." }] };
    const data = await (await POST(req(body))).json();
    expect(Object.keys(data.routes)).toEqual(["s2"]);
    expect(data.routes.s2.productLabel.length).toBeGreaterThan(0);
    expect((await POST(req({ ...body, steps: [{ ...body.steps[0], key: "bad key!" }] }))).status).toBe(400);
    expect(FLOW_ROUTE_RATE_LIMIT.limit).toBeGreaterThan(FLOW_STEP_RATE_LIMIT.limit);
  });
});

describe("/api/flow/example", () => {
  const get = (qs: string) => getExample(new NextRequest(`https://www.promptea.me/api/flow/example?${qs}`));

  test.each(FLOW_EXAMPLE_IDS)("%s: a routed v2 plan, cached publicly", async (id) => {
    const res = await get(`id=${id}&lang=pt`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("public");
    const plan = await res.json();
    expect(plan.v).toBe(2);
    expect(plan.lang).toBe("pt");
    expect(plan.source).toBe("example");
    expect(plan.exampleId).toBe(id);
    expect(plan.steps.every((s: { key: string; route: { productLabel: string } }) => s.key && s.route.productLabel)).toBe(true);
  });

  test("unknown id or language → 404", async () => {
    expect((await get("id=nope&lang=en")).status).toBe(404);
    expect((await get("id=prompt-chaining&lang=xx")).status).toBe(404);
    expect((await get("")).status).toBe(404);
  });
});
