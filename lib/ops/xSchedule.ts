// lib/ops/xSchedule.ts
//
// v2.1.6 — "are there tweets scheduled for the next 48 hours?" (pure: no I/O).
//
// Why: on Sunday 2026-12-20 the routine promptea-weekly-tweets got a 429 from
// Buffer (the 1,000 requests every 30 days were used up), scheduled nothing for
// the week and nobody was told. The daily alert now asks Buffer once a day.
//
// Two answers must never be mixed up:
//   empty    Buffer answered and there is no scheduled post on X in the window;
//   unknown  Buffer did not answer, or not in a way we can read. The mail says
//            "no se pudo revisar Buffer", never "no hay tweets".
//
// Monday to Saturday only (Buenos Aires): on Sunday the routine itself is
// filling the week that starts on Monday.

import { editorialDate } from "@/lib/blog/dates";
import type { XFeedFailure } from "@/lib/social/feed";

export const X_SCHEDULE_WINDOW_HOURS = 48;
export const X_SCHEDULE_ROUTINE = "promptea-weekly-tweets";

export type XScheduleStatus =
  | { state: "not_checked" }
  | { state: "ok"; scheduled: number; nextAt: string }
  | { state: "empty" }
  | { state: "unknown"; reason: XFeedFailure };

/** What the Buffer source returns: the due time of every scheduled post on X. */
export type ScheduledTimes = { ok: true; dueAt: string[] } | { ok: false; reason: XFeedFailure };

/** Monday to Saturday in the editorial timezone. */
export function isScheduleCheckDay(now: Date): boolean {
  return new Date(`${editorialDate(now)}T12:00:00Z`).getUTCDay() !== 0;
}

export function evaluateXSchedule(times: ScheduledTimes, now: Date): XScheduleStatus {
  if (!times.ok) return { state: "unknown", reason: times.reason };
  const from = now.getTime();
  const to = from + X_SCHEDULE_WINDOW_HOURS * 3_600_000;
  const due = times.dueAt.map((iso) => Date.parse(iso)).filter((t) => t > from && t <= to);
  if (due.length === 0) return { state: "empty" };
  return { state: "ok", scheduled: due.length, nextAt: new Date(Math.min(...due)).toISOString() };
}

/** Does this result belong in an alert email of its own? */
export function xScheduleNeedsAlert(s: XScheduleStatus): boolean {
  return s.state === "empty" || s.state === "unknown";
}

const REASON_ES: Record<XFeedFailure, string> = {
  rate_limited: "respondió 429: el cupo de pedidos está agotado",
  unauthorized: "rechazó la clave",
  timeout: "no respondió a tiempo",
  upstream_error: "no respondió o dio un error",
  invalid_response: "respondió algo que no se pudo leer",
  not_configured: "falta la clave en el servidor",
};

/** The subject fragment and the sentence for the owner's email (Spanish), or null when there is nothing to report. */
export function xScheduleNotice(s: XScheduleStatus): { subject: string; text: string } | null {
  if (s.state === "empty") {
    return {
      subject: `no hay tweets programados para las próximas ${X_SCHEDULE_WINDOW_HOURS} horas`,
      text:
        `El canal de X no tiene ningún post programado en Buffer para las próximas ${X_SCHEDULE_WINDOW_HOURS} horas. ` +
        `Mirá la última corrida de ${X_SCHEDULE_ROUTINE} (domingos 10:00) y la cola en https://publish.buffer.com.`,
    };
  }
  if (s.state === "unknown") {
    return {
      subject: "no se pudo revisar Buffer",
      text: `No se pudo revisar Buffer (${REASON_ES[s.reason]}), así que no se sabe si hay tweets programados. Se vuelve a revisar mañana.`,
    };
  }
  return null;
}
