// lib/__tests__/blog.extra.test.ts
//
// The `extra` edition: the manual slot for a story published by hand on a day
// whose routine slots are already taken. It must follow the same-day rules of
// every story edition, never collide with another edition's document, and be
// labelled in the four languages.

import { describe, expect, test } from "vitest";
import { checkFreshness, editionDocId, editionIdempotencyKey } from "@/lib/blog/dates";
import { PublishPayloadSchema } from "@/lib/blog/types";
import { MAX_BACKDATE_DAYS, isStoryEdition, sectionOfEdition } from "@/lib/domain";
import { editionHeading } from "@/lib/seo/registry";
import en from "@/app/[lang]/dictionaries/en.json";
import es from "@/app/[lang]/dictionaries/es.json";
import pt from "@/app/[lang]/dictionaries/pt.json";
import zh from "@/app/[lang]/dictionaries/zh.json";
import { FIXED_INSTANT, TODAY, YESTERDAY, editorialDayOffset, makePayload } from "./blog.fixtures";

const now = FIXED_INSTANT;
const REASON = "The routine slots of that day were already taken by other stories.";

const extra = (eventDate: string, over: Record<string, unknown> = {}) => ({
  ...makePayload(),
  edition: "extra",
  eventDate,
  idempotencyKey: editionIdempotencyKey(eventDate, "extra"),
  ...over,
});

/** Top-level fields the schema complained about. */
const rejectedFields = (payload: unknown) => {
  const r = PublishPayloadSchema.safeParse(payload);
  return r.success ? [] : [...new Set(r.error.issues.map((i) => String(i.path[0])))];
};

describe("the extra edition", () => {
  test("is a story of the AI section with its own document", () => {
    expect(isStoryEdition("extra")).toBe(true);
    expect(sectionOfEdition("extra")).toBe("ai");
    expect(editionDocId(TODAY, "extra")).toBe(`ai-extra_${TODAY}`);
    for (const other of ["daily", "daily-morning", "tech-daily"] as const) {
      expect(editionDocId(TODAY, "extra")).not.toBe(editionDocId(TODAY, other));
    }
  });

  test("keeps the same-day guard: an earlier event needs the explicit override, up to the cap", () => {
    expect(checkFreshness(TODAY, { now, edition: "extra" })).toMatchObject({ ok: true, backdated: false });
    expect(checkFreshness(YESTERDAY, { now, edition: "extra" })).toMatchObject({ ok: false, reason: "stale_event" });
    expect(checkFreshness(YESTERDAY, { now, edition: "extra", allowBackdate: true })).toMatchObject({ ok: true, backdated: true, daysStale: 1 });
    expect(checkFreshness(editorialDayOffset(-MAX_BACKDATE_DAYS - 1), { now, edition: "extra", allowBackdate: true })).toMatchObject({ ok: false, reason: "backdate_too_old" });
  });

  test("the schema accepts it, and a backdated one only with a stated reason", () => {
    expect(PublishPayloadSchema.safeParse(extra(TODAY)).success).toBe(true);
    expect(PublishPayloadSchema.safeParse(extra(YESTERDAY, { allowBackdate: true, backdateReason: REASON })).success).toBe(true);
    expect(rejectedFields(extra(YESTERDAY, { allowBackdate: true }))).toEqual(["backdateReason"]);
  });

  test("the schema rejects another edition's key and a coverage window", () => {
    expect(rejectedFields(extra(TODAY, { idempotencyKey: editionIdempotencyKey(TODAY, "daily") }))).toEqual(["idempotencyKey"]);
    expect(rejectedFields(extra(TODAY, { coveredFrom: YESTERDAY, coveredTo: TODAY }))).toEqual(["coveredFrom"]);
  });

  test("has a label in the four dictionaries and a heading in llms.txt", () => {
    expect([en, es, pt, zh].map((d) => d.blog.edition.extra)).toEqual(["Extra", "Extra", "Extra", "特别版"]);
    expect(editionHeading("extra", "en")).toBe("AI Daily — extra edition");
    expect(editionHeading("extra", "es")).toBe("IA al Día — edición extra");
  });
});
