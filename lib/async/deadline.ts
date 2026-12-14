// lib/async/deadline.ts
//
// v2.1.0 — a deadline for work that might never settle.
//
// The MCP server hung (Part 1 of v2.1.0): when Firestore accepted the connection
// and never answered, a tool call waited past Vercel's 60 s limit and the agent
// saw nothing until a 504 — or, locally, forever. firebase-admin and the
// Streamable HTTP handler take no AbortSignal for that, so the wait is bounded
// here instead: the caller gets a DeadlineError on time and moves on.
//
// What a deadline does NOT do: cancel the work. A Firestore write that lost the
// race may still land later. Callers that time out a write must say so (the MCP
// tools tell the agent to re-read before retrying; every write there is
// idempotent).

export class DeadlineError extends Error {
  readonly code = "timeout" as const;
  readonly label: string;
  readonly ms: number;
  constructor(label: string, ms: number) {
    super(`${label} did not finish within ${ms} ms`);
    this.name = "DeadlineError";
    this.label = label;
    this.ms = ms;
  }
}

export const isDeadlineError = (err: unknown): err is DeadlineError => err instanceof DeadlineError;

/**
 * Settles with `work`, or rejects with a DeadlineError after `ms`. The timer is
 * cleared as soon as the work settles and never keeps the process alive.
 * A non-positive or non-finite `ms` means no deadline.
 */
export function withDeadline<T>(work: Promise<T> | (() => Promise<T>), ms: number, label: string): Promise<T> {
  const promise = typeof work === "function" ? Promise.resolve().then(work) : work;
  if (!Number.isFinite(ms) || ms <= 0) return promise;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DeadlineError(label, ms)), ms);
    (timer as { unref?: () => void }).unref?.();
  });
  return Promise.race([promise, expired]).finally(() => clearTimeout(timer));
}

export type StreamDeadlineHooks = {
  /** Sees every chunk that passes through, before the reader gets it. */
  onChunk?: (chunk: Uint8Array) => void;
  /** Runs once if the deadline hits: what it returns is the stream's last chunk. */
  onDeadline?: () => Uint8Array | undefined;
};

/**
 * Passes `body` through until it ends, or until `ms` have gone by. Then it writes
 * the `onDeadline` chunk, closes, and cancels the source, so a reader is never
 * left waiting on a stream whose producer is stuck. Errors and the reader's own
 * cancel go through unchanged.
 */
export function streamWithDeadline(body: ReadableStream<Uint8Array>, ms: number, hooks: StreamDeadlineHooks = {}): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let settled = false;
  const stop = () => {
    settled = true;
    clearTimeout(timer);
  };
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (!Number.isFinite(ms) || ms <= 0) return;
      timer = setTimeout(() => {
        if (settled) return;
        stop();
        const last = hooks.onDeadline?.();
        if (last) controller.enqueue(last);
        controller.close();
        reader.cancel(new DeadlineError("stream", ms)).catch(() => undefined);
      }, ms);
      (timer as { unref?: () => void }).unref?.();
    },
    async pull(controller) {
      if (settled) return;
      try {
        const { value, done } = await reader.read();
        if (settled) return;
        if (done) {
          stop();
          controller.close();
          return;
        }
        hooks.onChunk?.(value);
        controller.enqueue(value);
      } catch (err) {
        if (settled) return;
        stop();
        controller.error(err);
      }
    },
    cancel(reason) {
      stop();
      return reader.cancel(reason);
    },
  });
}
