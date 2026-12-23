// v2.1.5 — the morning edition also covers the evening before, from 20:00
// Buenos Aires (23:00 UTC), and only when the payload gives the event's time.

import { describe, expect, test } from "vitest";
import { checkFreshness, editionDayOf, morningEditionDay } from "@/lib/blog/dates";
import { BLOG_EDITIONS } from "@/lib/domain";
import { weekCandidates } from "@/lib/newsletter/compose";
import type { PublicArticle } from "@/lib/blog/types";

// Monday 21 December 2026, 09:10 in Buenos Aires.
const now = new Date("2026-12-21T12:10:00Z");
const TODAY = "2026-12-21";
const SUNDAY = "2026-12-20";
const NIGHT = "2026-12-20T23:03:00-03:00";

describe("checkFreshness — the morning window", () => {
  const morning = (eventDate: string, eventAt?: string | null) =>
    checkFreshness(eventDate, { now, edition: "daily-morning", eventAt });

  test("last night's event passes, and is not a backdated story", () => {
    expect(morning(SUNDAY, NIGHT)).toEqual({ ok: true, today: TODAY, backdated: false, daysStale: 1 });
  });

  test("the window opens at 20:00 sharp, whatever offset the time is written in", () => {
    expect(morning(SUNDAY, "2026-12-20T20:00:00-03:00").ok).toBe(true);
    expect(morning(SUNDAY, "2026-12-20T23:00:00Z").ok).toBe(true);
    expect(morning(SUNDAY, "2026-12-21T01:32:00Z").ok).toBe(true);
    expect(morning(SUNDAY, "2026-12-20T19:59:59-03:00")).toMatchObject({ ok: false, reason: "stale_event" });
  });

  test("without a time, yesterday's event is still stale", () => {
    expect(morning(SUNDAY)).toMatchObject({ ok: false, reason: "stale_event" });
    expect(morning(SUNDAY, null)).toMatchObject({ ok: false, reason: "stale_event" });
    expect(morning(SUNDAY, "not a date")).toMatchObject({ ok: false, reason: "stale_event" });
  });

  test("the night before last is out", () => {
    expect(morning("2026-12-19", "2026-12-19T22:00:00-03:00")).toMatchObject({ ok: false, reason: "stale_event" });
  });

  test("a time that belongs to another day does not open the window", () => {
    expect(morning(SUNDAY, "2026-12-19T22:00:00-03:00").ok).toBe(false);
  });

  test("today's event still passes, but not one that has not happened yet", () => {
    expect(morning(TODAY)).toMatchObject({ ok: true, daysStale: 0 });
    expect(morning(TODAY, "2026-12-21T08:00:00-03:00")).toMatchObject({ ok: true, daysStale: 0 });
    expect(morning(TODAY, "2026-12-21T09:30:00-03:00")).toMatchObject({ ok: false, reason: "future_event" });
  });

  test.each(BLOG_EDITIONS.filter((e) => e !== "daily-morning"))("%s keeps the same-day rule", (edition) => {
    expect(checkFreshness(SUNDAY, { now, edition, eventAt: NIGHT })).toMatchObject({ ok: false, reason: "stale_event" });
  });
});

describe("the day a morning story belongs to", () => {
  test("from 20:00 it is the next day, across a month and a year", () => {
    expect(morningEditionDay(SUNDAY, NIGHT)).toBe(TODAY);
    expect(morningEditionDay(SUNDAY, "2026-12-20T15:00:00-03:00")).toBe(SUNDAY);
    expect(morningEditionDay("2026-12-31", "2026-12-31T21:00:00-03:00")).toBe("2027-01-01");
  });

  test("the newsletter puts it in the week it ran, not in the one already sent", () => {
    const story = {
      edition: "daily-morning",
      eventDate: SUNDAY,
      publishedAt: "2026-12-21T12:15:00Z",
      backdateReason: null,
    } as PublicArticle;
    expect(editionDayOf(story)).toBe(TODAY);
    expect(weekCandidates([story], { weekStart: "2026-12-14", weekEnd: SUNDAY } as never)).toEqual([]);
    expect(weekCandidates([story], { weekStart: TODAY, weekEnd: "2026-12-27" } as never)).toEqual([story]);
  });

  test("a disclosed late story and the other editions keep their event date", () => {
    const base = { eventDate: SUNDAY, publishedAt: "2026-12-21T12:15:00Z" };
    expect(editionDayOf({ ...base, edition: "daily-morning", backdateReason: "It surfaced late." })).toBe(SUNDAY);
    expect(editionDayOf({ ...base, edition: "daily", backdateReason: null })).toBe(SUNDAY);
  });
});
