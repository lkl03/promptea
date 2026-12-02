import { describe, expect, test, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/telemetry/server", () => {
  return {
    setFeedback: vi.fn().mockResolvedValue({ ok: true }),
  };
});

import { setFeedback } from "@/lib/telemetry/server";
import { POST } from "@/app/api/feedback/route"; // <- ajustá si difiere

// v1.9.2: the route answers bots (and requests with no user agent) without writing.
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

describe("API /api/feedback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("stores feedback in firebase via setFeedback()", async () => {
    const req = new NextRequest("http://localhost/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": BROWSER_UA },
      body: JSON.stringify({
        analysisId: "123e4567-e89b-12d3-a456-426614174000",
        helpful: "no",
        reason: "It missed the output format.",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    expect(setFeedback).toHaveBeenCalledTimes(1);
    expect(vi.mocked(setFeedback).mock.calls[0][0]).toEqual({
      analysisId: "123e4567-e89b-12d3-a456-426614174000",
      helpful: "no",
      reason: "It missed the output format.",
    });
  });

  test("rejects invalid analysisId", async () => {
    const req = new NextRequest("http://localhost/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": BROWSER_UA },
      body: JSON.stringify({
        analysisId: "short",
        helpful: "yes",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
