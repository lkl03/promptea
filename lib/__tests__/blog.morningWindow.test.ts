// v2.1.5 — the morning edition also covers the evening before, from 20:00
// Buenos Aires (23:00 UTC), and only when the payload gives the event's time.

import { describe, expect, test } from "vitest";
import { checkFreshness, editionDayOf, morningEditionDay, payloadKeyDay } from "@/lib/blog/dates";
import { BLOG_EDITIONS } from "@/lib/domain";
import { weekCandidates } from "@/lib/newsletter/compose";
import type { PublicArticle } from "@/lib/blog/types";

// Tuesday 22 December 2026, 09:10 in Buenos Aires.
const now = new Date("2026-12-22T12:10:00Z");
const TODAY = "2026-12-22";
const YESTERDAY = "2026-12-21";
const NIGHT = "2026-12-21T23:03:00-03:00";

describe("checkFreshness — the morning window", () => {
  const morning = (eventDate: string, eventAt?: string | null) =>
    checkFreshness(eventDate, { now, edition: "daily-morning", eventAt });

  test("last night's event passes, and is not a backdated story", () => {
    expect(morning(YESTERDAY, NIGHT)).toEqual({ ok: true, today: TODAY, backdated: false, daysStale: 1 });
  });

  test("the window opens at 20:00 sharp, whatever offset the time is written in", () => {
    expect(morning(YESTERDAY, "2026-12-21T20:00:00-03:00").ok).toBe(true);
    expect(morning(YESTERDAY, "2026-12-21T23:00:00Z").ok).toBe(true);
    expect(morning(YESTERDAY, "2026-12-22T01:32:00Z").ok).toBe(true);
    expect(morning(YESTERDAY, "2026-12-21T19:59:59-03:00")).toMatchObject({ ok: false, reason: "stale_event" });
  });

  test("without a time, yesterday's event is still stale", () => {
    expect(morning(YESTERDAY)).toMatchObject({ ok: false, reason: "stale_event" });
    expect(morning(YESTERDAY, null)).toMatchObject({ ok: false, reason: "stale_event" });
    expect(morning(YESTERDAY, "not a date")).toMatchObject({ ok: false, reason: "stale_event" });
  });

  test("the night before last is out", () => {
    expect(morning("2026-12-20", "2026-12-20T22:00:00-03:00")).toMatchObject({ ok: false, reason: "stale_event" });
  });

  test("a time that belongs to another day does not open the window", () => {
    expect(morning(YESTERDAY, "2026-12-20T22:00:00-03:00").ok).toBe(false);
  });

  test("today's event still passes, but not one that has not happened yet", () => {
    expect(morning(TODAY)).toMatchObject({ ok: true, daysStale: 0 });
    expect(morning(TODAY, "2026-12-22T08:00:00-03:00")).toMatchObject({ ok: true, daysStale: 0 });
    expect(morning(TODAY, "2026-12-22T09:30:00-03:00")).toMatchObject({ ok: false, reason: "future_event" });
  });

  test.each(BLOG_EDITIONS.filter((e) => e !== "daily-morning"))("%s keeps the same-day rule", (edition) => {
    expect(checkFreshness(YESTERDAY, { now, edition, eventAt: NIGHT })).toMatchObject({ ok: false, reason: "stale_event" });
  });
});

describe("v2.1.8 — on Mondays the window is all of Sunday", () => {
  const monday = new Date("2026-12-28T12:10:00Z");
  const check = (eventDate: string, over: object = {}) =>
    checkFreshness(eventDate, { now: monday, edition: "daily-morning", ...over });

  test("any time on Sunday, or no time at all", () => {
    const ok = { ok: true, today: "2026-12-28", backdated: false, daysStale: 1 };
    expect(check("2026-12-27")).toEqual(ok);
    expect(check("2026-12-27", { eventAt: "2026-12-27T00:00:00-03:00" })).toEqual(ok);
    expect(check("2026-12-27", { eventAt: "2026-12-27T11:50:31-03:00" })).toEqual(ok);
  });

  test("Saturday stays out, late at night included", () => {
    expect(check("2026-12-26")).toMatchObject({ ok: false, reason: "stale_event" });
    expect(check("2026-12-26", { eventAt: "2026-12-26T23:00:00-03:00" })).toMatchObject({ ok: false, reason: "stale_event" });
  });

  test("on Tuesday, Sunday is stale again", () => {
    expect(check("2026-12-27", { now: new Date("2026-12-29T12:10:00Z") })).toMatchObject({ ok: false, reason: "stale_event" });
  });

  test("the evening edition does not take Sunday, and a declared backdate stays declared", () => {
    expect(check("2026-12-27", { edition: "daily" })).toMatchObject({ ok: false, reason: "stale_event" });
    expect(check("2026-12-27", { allowBackdate: true })).toMatchObject({ ok: true, backdated: true });
    expect(payloadKeyDay({ edition: "daily-morning", eventDate: "2026-12-27", allowBackdate: true })).toBe("2026-12-27");
    expect(payloadKeyDay({ edition: "daily-morning", eventDate: "2026-12-27" })).toBe("2026-12-28");
    expect(payloadKeyDay({ edition: "daily", eventDate: "2026-12-27" })).toBe("2026-12-27");
  });
});

describe("the day a morning story belongs to", () => {
  test("from 20:00 it is the next day, across a month and a year", () => {
    expect(morningEditionDay(YESTERDAY, NIGHT)).toBe(TODAY);
    expect(morningEditionDay(YESTERDAY, "2026-12-21T15:00:00-03:00")).toBe(YESTERDAY);
    expect(morningEditionDay("2026-12-31", "2026-12-31T21:00:00-03:00")).toBe("2027-01-01");
  });

  test("the newsletter puts it in the week it ran, not in the one already sent", () => {
    const story = {
      edition: "daily-morning",
      eventDate: YESTERDAY,
      publishedAt: "2026-12-22T12:15:00Z",
      backdateReason: null,
    } as PublicArticle;
    expect(editionDayOf(story)).toBe(TODAY);
    expect(weekCandidates([story], { weekStart: "2026-12-14", weekEnd: YESTERDAY } as never)).toEqual([]);
    expect(weekCandidates([story], { weekStart: TODAY, weekEnd: "2026-12-27" } as never)).toEqual([story]);
  });

  test("a disclosed late story and the other editions keep their event date", () => {
    const base = { eventDate: YESTERDAY, publishedAt: "2026-12-22T12:15:00Z" };
    expect(editionDayOf({ ...base, edition: "daily-morning", backdateReason: "It surfaced late." })).toBe(YESTERDAY);
    expect(editionDayOf({ ...base, edition: "daily", backdateReason: null })).toBe(YESTERDAY);
  });
});
