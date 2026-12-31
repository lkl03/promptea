// POST /api/internal/blog/publish — authentication, replay protection, the
// same-day freshness guard, idempotency outcomes, and the secret-safety
// contract. lib/blog/server.ts is fully mocked, so no Firestore is touched.

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { createHmac, randomUUID } from "crypto";

const publishPostMock = vi.fn();
const recordRunMock = vi.fn().mockResolvedValue({ ok: true });

vi.mock("@/lib/blog/server", () => ({
  publishPost: (...args: unknown[]) => publishPostMock(...args),
  recordRun: (...args: unknown[]) => recordRunMock(...args),
}));

const revalidateListingsMock = vi.fn();
vi.mock("@/lib/blog/cached", () => ({
  revalidateBlogListings: () => revalidateListingsMock(),
}));

import { POST } from "@/app/api/internal/blog/publish/route";
import { addDays, dailyIdempotencyKey, editionIdempotencyKey, editorialDate } from "@/lib/blog/dates";

const SECRET = "a".repeat(48);
const ENDPOINT = "http://localhost/api/internal/blog/publish";

function localeContent(slug: string, lang: "en" | "es") {
  const es = lang === "es";
  return {
    slug,
    title: es
      ? "OpenAI presenta un nuevo modelo de razonamiento para desarrolladores"
      : "OpenAI ships a new reasoning model aimed at developers",
    deck: es
      ? "La compañía publicó la tarjeta del modelo y habilitó el acceso por API el mismo día."
      : "The company published a model card and enabled API access on the same day.",
    summary: es
      ? "OpenAI anunció un modelo de razonamiento con acceso inmediato por API. La documentación oficial confirma los límites de contexto y el precio por token."
      : "OpenAI announced a reasoning model with immediate API access. Official documentation confirms the context limits and per-token pricing.",
    body: [
      { type: "paragraph" as const, text: es ? "La empresa publicó el anuncio hoy." : "The company published the announcement today." },
      { type: "heading" as const, level: 2 as const, text: es ? "Qué cambia" : "What changes" },
      { type: "list" as const, ordered: false, items: [es ? "Acceso por API" : "API access"] },
    ],
    whyItMatters: [es ? "Cambia el costo por token para tareas de razonamiento." : "It changes per-token cost for reasoning tasks."],
    keyTakeaways: [es ? "Disponible hoy por API." : "Available today via API."],
    seoTitle: es ? "Nuevo modelo de razonamiento" : "New reasoning model",
    metaDescription: es
      ? "Qué anunció la compañía, qué está confirmado oficialmente y qué falta verificar de forma independiente."
      : "What the company announced, what is officially confirmed, and what still needs independent verification.",
  };
}

function makePayload(overrides: Record<string, unknown> = {}) {
  const today = editorialDate();
  return {
    idempotencyKey: dailyIdempotencyKey(today),
    routineRunId: "run-test-0001",
    canonicalSlug: "openai-reasoning-model-launch",
    status: "published",
    eventDate: today,
    importance: "P1",
    category: "model-release",
    tags: ["openai"],
    companies: ["OpenAI"],
    models: ["o-series"],
    locales: {
      en: localeContent("openai-reasoning-model-launch", "en"),
      es: localeContent("openai-modelo-razonamiento-lanzamiento", "es"),
    },
    sources: [
      {
        title: "Introducing the new reasoning model",
        publisher: "OpenAI",
        url: "https://openai.com/index/new-reasoning-model",
        sourceType: "announcement",
        primary: true,
        publishedAt: today,
        accessedAt: today,
      },
      {
        title: "OpenAI launches reasoning model with same-day API access",
        publisher: "Independent Outlet",
        url: "https://example.com/openai-reasoning-model",
        sourceType: "reporting",
        primary: false,
        publishedAt: today,
        accessedAt: today,
      },
    ],
    ...overrides,
  };
}

/** Build a correctly signed request. `tamperBody` signs one body but sends another. */
function signedRequest(
  payload: unknown,
  opts: {
    secret?: string;
    nonce?: string;
    timestamp?: number;
    signature?: string;
    tamperBody?: unknown;
    contentType?: string;
  } = {}
): NextRequest {
  const body = JSON.stringify(payload);
  const timestamp = String(opts.timestamp ?? Math.floor(Date.now() / 1000));
  const nonce = opts.nonce ?? randomUUID();
  const signature =
    opts.signature ??
    createHmac("sha256", opts.secret ?? SECRET)
      .update(`${timestamp}.${nonce}.${body}`)
      .digest("hex");

  return new NextRequest(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": opts.contentType ?? "application/json",
      "x-promptea-timestamp": timestamp,
      "x-promptea-nonce": nonce,
      "x-promptea-signature": signature,
    },
    body: opts.tamperBody !== undefined ? JSON.stringify(opts.tamperBody) : body,
  });
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return editorialDate(d);
}

describe("API /api/internal/blog/publish", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.BLOG_PUBLISH_SECRET = SECRET;
    publishPostMock.mockResolvedValue({
      outcome: "published",
      id: "ai-daily_2026-08-08",
      canonicalSlug: "openai-reasoning-model-launch",
    });
    recordRunMock.mockResolvedValue({ ok: true });
  });

  // --- authentication -------------------------------------------------------

  test("missing auth headers → 401 and nothing is written", async () => {
    const res = await POST(
      new NextRequest(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(makePayload()),
      })
    );
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("unauthorized");
    expect(publishPostMock).not.toHaveBeenCalled();
  });

  test("wrong secret → 401 invalid_signature", async () => {
    const res = await POST(signedRequest(makePayload(), { secret: "b".repeat(48) }));
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("invalid_signature");
    expect(publishPostMock).not.toHaveBeenCalled();
  });

  test("garbage signature of the wrong length → 401, does not throw", async () => {
    const res = await POST(signedRequest(makePayload(), { signature: "abcd" }));
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("invalid_signature");
  });

  test("tampered body with a valid signature over different content → 401", async () => {
    const honest = makePayload();
    const malicious = makePayload({ canonicalSlug: "attacker-controlled-slug" });
    const res = await POST(signedRequest(honest, { tamperBody: malicious }));
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("invalid_signature");
    expect(publishPostMock).not.toHaveBeenCalled();
  });

  test("timestamp outside the replay window → 401 stale_timestamp", async () => {
    const old = Math.floor(Date.now() / 1000) - 600;
    const res = await POST(signedRequest(makePayload(), { timestamp: old }));
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("stale_timestamp");
  });

  test("replaying the same nonce → 409 replay_detected, published only once", async () => {
    const nonce = randomUUID();
    const payload = makePayload();
    const first = await POST(signedRequest(payload, { nonce }));
    expect(first.status).toBe(201);

    const second = await POST(signedRequest(payload, { nonce }));
    expect(second.status).toBe(409);
    expect(((await second.json()) as { error: string }).error).toBe("replay_detected");
    expect(publishPostMock).toHaveBeenCalledTimes(1);
  });

  test("unset secret → 503 publishing_disabled, never 401 and never open", async () => {
    delete process.env.BLOG_PUBLISH_SECRET;
    const res = await POST(signedRequest(makePayload()));
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: string }).error).toBe("publishing_disabled");
    expect(publishPostMock).not.toHaveBeenCalled();
  });

  test("a too-short secret is treated as misconfiguration, not a weak key", async () => {
    process.env.BLOG_PUBLISH_SECRET = "short";
    const res = await POST(signedRequest(makePayload(), { secret: "short" }));
    expect(res.status).toBe(503);
  });

  // --- transport hygiene ----------------------------------------------------

  test("non-JSON content type → 415", async () => {
    const res = await POST(signedRequest(makePayload(), { contentType: "text/plain" }));
    expect(res.status).toBe(415);
  });

  test("oversized declared body → 413", async () => {
    const req = new NextRequest(ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": String(2 * 1024 * 1024),
        "x-promptea-timestamp": String(Math.floor(Date.now() / 1000)),
        "x-promptea-nonce": randomUUID(),
        "x-promptea-signature": "00",
      },
      body: JSON.stringify(makePayload()),
    });
    const res = await POST(req);
    expect(res.status).toBe(413);
  });

  // --- payload validation ---------------------------------------------------

  test("malformed payload → 400 validation", async () => {
    const res = await POST(signedRequest({ nope: true }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toBe("validation");
    expect(publishPostMock).not.toHaveBeenCalled();
  });

  // --- the same-day freshness guard ----------------------------------------

  test("yesterday's event → 422 stale_event, refused server-side", async () => {
    const yesterday = daysAgo(1);
    const res = await POST(
      signedRequest(
        makePayload({ eventDate: yesterday, idempotencyKey: dailyIdempotencyKey(yesterday) })
      )
    );
    expect(res.status).toBe(422);
    const data = (await res.json()) as { error: string; eventDate: string; today: string };
    expect(data.error).toBe("stale_event");
    expect(data.eventDate).toBe(yesterday);
    expect(data.today).toBe(editorialDate());
    expect(publishPostMock).not.toHaveBeenCalled();
  });

  test("a source published today cannot smuggle in yesterday's event", async () => {
    const today = editorialDate();
    const yesterday = daysAgo(1);
    // Sources are all dated today; only the EVENT is stale. Must still refuse.
    const payload = makePayload({
      eventDate: yesterday,
      idempotencyKey: dailyIdempotencyKey(yesterday),
    }) as Record<string, unknown> & { sources: Array<{ publishedAt: string; accessedAt: string }> };
    payload.sources = payload.sources.map((s) => ({ ...s, publishedAt: today, accessedAt: today }));

    const res = await POST(signedRequest(payload));
    expect(res.status).toBe(422);
    expect(((await res.json()) as { error: string }).error).toBe("stale_event");
    expect(publishPostMock).not.toHaveBeenCalled();
  });

  test("a post-dated event → 422 future_event", async () => {
    const tomorrow = editorialDate(new Date(Date.now() + 36 * 60 * 60 * 1000));
    const res = await POST(
      signedRequest(makePayload({ eventDate: tomorrow, idempotencyKey: dailyIdempotencyKey(tomorrow) }))
    );
    expect(res.status).toBe(422);
    expect(((await res.json()) as { error: string }).error).toBe("future_event");
  });

  test("a backdated DRAFT is allowed — only publication is date-gated", async () => {
    const yesterday = daysAgo(1);
    publishPostMock.mockResolvedValue({
      outcome: "published",
      id: `ai-daily_${yesterday}`,
      canonicalSlug: "openai-reasoning-model-launch",
    });
    const res = await POST(
      signedRequest(
        makePayload({
          status: "draft",
          eventDate: yesterday,
          idempotencyKey: dailyIdempotencyKey(yesterday),
        })
      )
    );
    expect(res.status).toBe(201);
    expect(publishPostMock).toHaveBeenCalledTimes(1);
  });

  // --- v2.1.5: the morning edition and the evening before -------------------

  describe("a morning story about last night", () => {
    // Fixed Tuesday, 09:10 in Buenos Aires: Mondays have their own rule (v2.1.8).
    const today = "2026-12-22";
    const yesterday = addDays(today, -1);
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${today}T12:10:00Z`) });
    });
    afterEach(() => {
      vi.useRealTimers();
    });
    const night = (over: Record<string, unknown> = {}) =>
      makePayload({
        edition: "daily-morning",
        eventDate: yesterday,
        eventAt: `${yesterday}T22:30:00-03:00`,
        idempotencyKey: editionIdempotencyKey(today, "daily-morning"),
        ...over,
      });

    test("is published, and the dry run says it is an overnight story", async () => {
      expect((await POST(signedRequest(night()))).status).toBe(201);
      const dry = await POST(signedRequest(night({ dryRun: true })));
      expect(dry.status).toBe(200);
      expect(await dry.json()).toMatchObject({ overnight: true, backdated: false, eventDate: yesterday });
    });

    test("before 20:00, or without the time, it is refused under either key", async () => {
      for (const eventAt of [`${yesterday}T19:59:00-03:00`, undefined]) {
        expect((await POST(signedRequest(night({ eventAt })))).status).toBe(400);
        const own = night({ eventAt, idempotencyKey: editionIdempotencyKey(yesterday, "daily-morning") });
        const res = await POST(signedRequest(own));
        expect(res.status).toBe(422);
        expect(((await res.json()) as { error: string }).error).toBe("stale_event");
      }
      expect(publishPostMock).not.toHaveBeenCalled();
    });

    test("eventAt is refused on another edition, on another day, with a backdate or without an offset", async () => {
      const cases = [
        night({ edition: "daily", idempotencyKey: dailyIdempotencyKey(yesterday) }),
        night({ eventAt: `${addDays(today, -2)}T22:30:00-03:00`, idempotencyKey: editionIdempotencyKey(yesterday, "daily-morning") }),
        night({ allowBackdate: true, backdateReason: "It surfaced late, after the edition." }),
        night({ eventAt: `${yesterday}T22:30:00` }),
      ];
      for (const c of cases) {
        const res = await POST(signedRequest(c));
        expect(res.status).toBe(400);
        expect(JSON.stringify(await res.json())).toContain("eventAt");
      }
    });

    test("v2.1.8: on Monday, any Sunday event passes under Monday's key, with or without a time", async () => {
      vi.setSystemTime(new Date("2026-12-28T12:10:00Z"));
      const sunday = (over: Record<string, unknown> = {}) =>
        night({ eventDate: "2026-12-27", eventAt: undefined, idempotencyKey: editionIdempotencyKey("2026-12-28", "daily-morning"), ...over });
      expect((await POST(signedRequest(sunday()))).status).toBe(201);
      expect((await POST(signedRequest(sunday({ eventAt: "2026-12-27T11:50:00-03:00" })))).status).toBe(201);

      const saturday = sunday({ eventDate: "2026-12-26", idempotencyKey: editionIdempotencyKey("2026-12-26", "daily-morning") });
      const res = await POST(signedRequest(saturday));
      expect(res.status).toBe(422);
      expect(((await res.json()) as { error: string }).error).toBe("stale_event");
    });
  });

  // --- idempotency outcomes -------------------------------------------------

  test("valid same-day story → 201 with both locale URLs", async () => {
    const res = await POST(signedRequest(makePayload()));
    expect(res.status).toBe(201);
    const data = (await res.json()) as {
      ok: boolean;
      outcome: string;
      urls: { en: string; es: string };
    };
    expect(data.ok).toBe(true);
    expect(data.outcome).toBe("published");
    expect(data.urls.en).toBe("/en/blog/openai-reasoning-model-launch");
    expect(data.urls.es).toBe("/es/blog/openai-modelo-razonamiento-lanzamiento");
    expect((data.urls as Record<string, string>).zh).toBeUndefined();
  });

  test("v1.8.9: a story with Chinese text also returns its /zh URL (the routine checks it)", async () => {
    const base = makePayload();
    const zh = {
      ...localeContent("openai-tuili-moxing-fabu", "en"),
      title: "OpenAI为开发者推出新的推理模型，当天即可通过API使用",
      deck: "OpenAI发布了这款推理模型的模型卡：上下文限制和按token计价都已在官方文档中确认，今天起在公开API中提供。",
      summary: "OpenAI宣布推出一款推理模型，并从今天起可通过公开API使用。官方文档确认了上下文限制和按token计价。这篇报道说明了哪些已经确认、哪些还不清楚。",
      seoTitle: "OpenAI推出新的推理模型（当天开放API）",
      metaDescription: "OpenAI发布了新推理模型的模型卡：上下文限制和按token计价已在官方文档中确认，今天起可通过公开API使用。",
    };
    const res = await POST(signedRequest({ ...base, locales: { ...base.locales, zh } }));
    expect(res.status).toBe(201);
    const data = (await res.json()) as { urls: Record<string, string> };
    expect(data.urls.zh).toBe("/zh/blog/openai-tuili-moxing-fabu");
  });

  test("a retry after a successful publish → 200 already_published, no duplicate", async () => {
    publishPostMock.mockResolvedValue({
      outcome: "already_published",
      id: "ai-daily_2026-08-08",
      canonicalSlug: "openai-reasoning-model-launch",
    });
    revalidateListingsMock.mockClear();
    const res = await POST(signedRequest(makePayload()));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { outcome: string }).outcome).toBe("already_published");
    // Nothing new to list: the cached listings are left alone.
    expect(revalidateListingsMock).not.toHaveBeenCalled();
  });

  test("v1.9.1 hotfix: a new publish drops the cached listings (indexes, home)", async () => {
    publishPostMock.mockResolvedValue({
      outcome: "published",
      id: "ai-daily_2026-08-08",
      canonicalSlug: "openai-reasoning-model-launch",
    });
    revalidateListingsMock.mockClear();
    const res = await POST(signedRequest(makePayload()));
    expect(res.status).toBe(201);
    expect(revalidateListingsMock).toHaveBeenCalledTimes(1);
  });

  test("slug collision → 409 slug_conflict", async () => {
    publishPostMock.mockResolvedValue({
      outcome: "slug_conflict",
      conflictingId: "ai-daily_2026-08-01",
      slug: "openai-reasoning-model-launch",
    });
    const res = await POST(signedRequest(makePayload()));
    expect(res.status).toBe(409);
    expect(((await res.json()) as { error: string }).error).toBe("slug_conflict");
  });

  test("dryRun validates without writing", async () => {
    const res = await POST(signedRequest(makePayload({ dryRun: true })));
    expect(res.status).toBe(200);
    const data = (await res.json()) as { dryRun: boolean; primarySourceCount: number };
    expect(data.dryRun).toBe(true);
    expect(data.primarySourceCount).toBe(1);
    expect(publishPostMock).not.toHaveBeenCalled();
  });

  test("Firestore failure → 503 unavailable, no crash", async () => {
    publishPostMock.mockRejectedValue(new Error("firestore down"));
    const res = await POST(signedRequest(makePayload()));
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: string }).error).toBe("unavailable");
  });

  // --- secret safety --------------------------------------------------------

  test("no response ever echoes the publishing secret", async () => {
    const cases = [
      await POST(signedRequest(makePayload())),
      await POST(signedRequest(makePayload(), { secret: "b".repeat(48) })),
      await POST(signedRequest({ nope: true })),
    ];
    for (const res of cases) {
      const text = await res.text();
      expect(text).not.toContain(SECRET);
      expect(text.toLowerCase()).not.toContain("blog_publish_secret");
    }
  });
});

// v1.8.6 — IndexNow ping after a new publish (lib/seo/indexnow.ts).
describe("API /api/internal/blog/publish — IndexNow", () => {
  const indexNowCalls = () =>
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.filter(([url]) => String(url).includes("indexnow"));

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.BLOG_PUBLISH_SECRET = SECRET;
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.promptea.me";
    publishPostMock.mockResolvedValue({ outcome: "published", id: "ai-daily_x", canonicalSlug: "x" });
    recordRunMock.mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 202 })));
  });

  test("a new story is submitted with its en/es URLs and the AI Daily index when INDEXNOW_KEY is set", async () => {
    process.env.INDEXNOW_KEY = "0123456789abcdef0123456789abcdef";
    try {
      const payload = makePayload();
      const res = await POST(signedRequest(payload));
      expect(res.status).toBe(201);
      await new Promise((r) => setTimeout(r, 0));
      const calls = indexNowCalls();
      expect(calls).toHaveLength(1);
      const body = JSON.parse(String((calls[0][1] as RequestInit).body)) as { host: string; key: string; keyLocation: string; urlList: string[] };
      expect(body.host).toBe("www.promptea.me");
      expect(body.keyLocation).toBe("https://www.promptea.me/indexnow-key.txt");
      const locales = (payload as { locales: Record<"en" | "es", { slug: string }> }).locales;
      expect(body.urlList).toEqual([
        `https://www.promptea.me/en/blog/${locales.en.slug}`,
        "https://www.promptea.me/en/blog",
        `https://www.promptea.me/es/blog/${locales.es.slug}`,
        "https://www.promptea.me/es/blog",
      ]);
    } finally {
      delete process.env.INDEXNOW_KEY;
    }
  });

  test("nothing is pinged without a key, for an already-published story, or on a dry run", async () => {
    delete process.env.INDEXNOW_KEY;
    expect((await POST(signedRequest(makePayload()))).status).toBe(201);
    process.env.INDEXNOW_KEY = "0123456789abcdef0123456789abcdef";
    try {
      publishPostMock.mockResolvedValue({ outcome: "already_published", id: "ai-daily_x", canonicalSlug: "x" });
      expect((await POST(signedRequest(makePayload()))).status).toBe(200);
      expect((await POST(signedRequest(makePayload({ dryRun: true })))).status).toBe(200);
      await new Promise((r) => setTimeout(r, 0));
      expect(indexNowCalls()).toHaveLength(0);
    } finally {
      delete process.env.INDEXNOW_KEY;
    }
  });
});
