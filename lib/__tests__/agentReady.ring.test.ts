// v1.9.1 — the score ring and the copy of the redesigned Agent-Ready journey.

import { describe, expect, it } from "vitest";

import { ringSegments } from "@/components/agentReady/ScoreRing";
import { RAIL_SECTIONS } from "@/components/agentReady/StageRail";
import { fmt } from "@/components/agentReady/shared";
import { CHECK_IDS } from "@/lib/agentReady/types";
import { CHECK_WEIGHTS } from "@/lib/agentReady/weights";
import { LANGS } from "@/lib/domain";
import { agentReadyCopy } from "@/lib/seo/content/agentReadyContent";

/** Start and end of an arc `M x y A r r 0 f 1 x y`, as angles in degrees clockwise from 12 o'clock. */
function angles(d: string): { from: number; to: number; large: boolean } {
  const m = /^M ([\d.-]+) ([\d.-]+) A 84 84 0 ([01]) 1 ([\d.-]+) ([\d.-]+)$/.exec(d);
  if (!m) throw new Error(`not an arc: ${d}`);
  const angle = (x: number, y: number) => (((Math.atan2(y - 100, x - 100) * 180) / Math.PI + 90 + 360) % 360);
  return { from: angle(Number(m[1]), Number(m[2])), to: angle(Number(m[4]), Number(m[5])), large: m[3] === "1" };
}

describe("score ring", () => {
  const segments = ringSegments();

  it("has one segment per check, in catalogue order", () => {
    expect(segments.map((s) => s.id)).toEqual([...CHECK_IDS]);
  });

  it("gives each check an arc as long as its weight, so the ring is the 100 points", () => {
    expect(CHECK_IDS.reduce((sum, id) => sum + CHECK_WEIGHTS[id], 0)).toBe(100);
    let at = 0;
    for (const s of segments) {
      const w = CHECK_WEIGHTS[s.id];
      const a = angles(s.d);
      // Half a gap (0.25 points = 0.9°) is taken from each end.
      expect(a.from, s.id).toBeCloseTo(((at + 0.25) / 100) * 360, 1);
      expect(a.to, s.id).toBeCloseTo((((at + w - 0.25) / 100) * 360) % 360, 1);
      expect(a.large).toBe(false);
      at += w;
    }
  });

  it("leaves even the lightest check a visible arc", () => {
    const lightest = Math.min(...CHECK_IDS.map((id) => CHECK_WEIGHTS[id]));
    // 0.5 points of gap out of the lightest weight still leaves at least half of it.
    expect(lightest - 0.5).toBeGreaterThanOrEqual(lightest / 2);
  });
});

describe("journey copy", () => {
  it("names the five steps and fills the ring's sentences in every language", () => {
    for (const lang of LANGS) {
      const c = agentReadyCopy(lang);
      expect(c.rail.scan && c.rail.aria, lang).toBeTruthy();
      for (const s of RAIL_SECTIONS) expect(c.rail[s], `${lang} ${s}`).toBeTruthy();
      const sentence = fmt(c.score.segment, { title: c.checks["content.text"].title, status: c.status.pass, points: 12, max: 12 });
      expect(sentence, lang).not.toMatch(/\{\w+\}/);
      expect(sentence).toContain(c.checks["content.text"].title);
      for (const k of ["pass", "warn", "fail"] as const) expect(fmt(c.score.count[k], { n: 3 }), `${lang} ${k}`).toContain("3");
      expect(fmt(c.views.savings, { pct: 99 })).toContain("99");
      expect(fmt(c.views.savingsText, { pct: 92 })).toContain("92");
      expect(fmt(c.board.detailsAria, { title: "X" })).toContain("X");
    }
  });
});
