// lib/agentReady/walkthrough.ts
//
// v1.9.1 — the Agent-Ready walkthrough video shown in the home page's feature
// block. It is produced by a separate task; until its files exist this is
// `null` and the block shows its illustration in the same frame.
//
// To publish the video: put the files under public/agent-ready/ and fill this
// in. Nothing else changes: the frame keeps its 16:10 box either way, so the
// page does not shift.
//
//   export const AGENT_READY_WALKTHROUGH: Walkthrough | null = {
//     poster: "/agent-ready/walkthrough-poster.webp",
//     sources: [
//       { src: "/agent-ready/walkthrough.webm", type: "video/webm" },
//       { src: "/agent-ready/walkthrough.mp4", type: "video/mp4" },
//     ],
//     // Optional WebVTT captions, one per interface language that has them.
//     captions: { en: "/agent-ready/walkthrough.en.vtt", es: "/agent-ready/walkthrough.es.vtt" },
//   };

export type Walkthrough = {
  /** Shown until the visitor presses play. Same 16:10 ratio as the video. */
  poster: string;
  /** In order of preference (WebM first, MP4 as the fallback). */
  sources: Array<{ src: string; type: string }>;
  captions?: Partial<Record<string, string>>;
};

export const AGENT_READY_WALKTHROUGH: Walkthrough | null = null;
