# Promptea

A set of prompt and AI tools with an AI news desk. Since v2.0 the homepage (`/[lang]`) is a hub: the logo (the page's only `<h1>`) with lines to one bubble per function (Analyzer, Find the best AI, Flow, Agent-Ready, MCPs, AI Daily, Benchmarks, and Resources with Prompts, Guides, Models, Glossary and Library), with a strip of AI Daily headlines above it and, below, a prompt bar that hands off to the analyzer and the newsletter sign-up. The list of functions lives in one place, `lib/functions.ts`, read by the hub, the sidebar, the footer sitemap, How It Works, About, `llms.txt` and the JSON-LD. An icon sidebar (`components/SideNav.tsx`; a drawer on phones) carries the navigation on every page, with Promptea's latest posts on X, the version and the copyright at its foot. The top row holds the language pill and **Customize** (`components/customize/CustomizePanel.tsx`, `lib/prefs.ts`): animated background on or off and its motif (bubbles, ripples, gradients), five typefaces and the hover colour, stored in `localStorage` only. A page for AI agents (`/[lang]/agents`) is linked from a floating pill.

- **Improve Prompt** (`/[lang]/analyzer`, the homepage until v1.7.0 — old `/[lang]?prompt=…` links are redirected with their parameters) — analyze your prompt, detect issues, score it, and generate a genuinely personalized improved version tailored to each AI (GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Perplexity) and your goal (text, study, code, data/JSON, image, marketing, translation, summarization).
- **Find the Best AI** (`/[lang]/best-ai`) — paste a prompt and get a deterministic, explainable recommendation of which AI, model, or working environment (e.g. Claude Code vs. plain chat) fits it best, with ranked alternatives and concrete adaptation advice.
- **Prompt flow** (`/[lang]/flow`, v1.8.9; Flow v2 in v2.0) — write a big task and get it split into a tree of ready-to-paste prompts: the main task on top, steps below in the order to run them, parallel branches on the same row, and the best AI for each step (routed by the deterministic matcher). Claude plans it within a hard spend cap; without AI the engine builds a basic plan. Since v2.0 every branch ends in a validation gate, steps can be reordered, edited, regenerated or split, 6 examples open ready-made, flows save to the Library, and a flow exports to Claude Code, Codex or Orca (experimental).
- **Agent-Ready** (`/[lang]/agent-ready`, v1.9.0; redone in v1.9.1) — drop a site in and see how ready it is for AI agents: what an agent reads without JavaScript, markdown, structured data, API and MCP discovery, bot access. A score out of 100 from 21 deterministic checks, a fix plan the owner's coding agent implements through Promptea's MCP server, and an executive report saved as a PDF.
- **MCPs** (`/[lang]/mcps`, v2.1.0) — a directory of MCP servers with the install config for Claude Code, Claude Desktop, Cursor, VS Code, Codex and Windsurf (placeholders only, never values); a form to submit one from its GitHub repository, listed in the community section when it passes the automatic checks; and a creator (`/[lang]/mcps/new`) that downloads a TypeScript MCP server on the official SDK, built in the browser.
- **How Promptea works** (`/[lang]/how-it-works`, v1.8.1) — what it is, how a prompt is scored, supported AIs and prompt types, the FAQ and the product tour (hidden until it is recorded again on the v2 interface). The long explanation that used to sit at the bottom of the home page, with its `HowTo` + `FAQPage` JSON-LD, a markdown twin and a place in `llms.txt`.
- **Benchmarks** (`/[lang]/benchmarks`) — leaders per benchmark, frontier models, an explorable ranking table and what each benchmark measures, from OpenRouter's benchmarks API (server-side, cached, honest fallbacks).

Available in English, Spanish, Brazilian Portuguese and Simplified Chinese (`/en`, `/es`, `/pt` since v1.8.2, `/zh` since v1.8.7). AI Daily and the newsletter are written in English and Spanish. Voice dictation in both modes.

## Latest update — v2.1.8 (2026-12-28)

**On Mondays, the AI Daily morning edition covers all of Sunday,** whose evening edition looks at the week ahead. See **Same-day freshness** below.

## v2.1.7 (2026-12-27)

**One copy of the community MCP list, and an alert that does not call an empty morning a failure.** The `/mcps` pages and the sitemap share one cached list. The routine alert treats the optional AI Daily morning slot separately. See **Routine health and alert** below.

## v2.1.6 (2026-12-27)

**Fewer requests to Buffer, and a warning when there are no tweets scheduled.** The X feed has one cache for the whole site and refreshes every 6 hours, keeps the last good posts when Buffer fails, and the daily alert checks that there are tweets for the next 48 hours. See **X feed** and **Routine health and alert** below.

## v2.1.5 (2026-12-23)

**The AI Daily morning edition also covers the evening before,** from 20:00 Buenos Aires time, with the real date of the event on the page. What came out after the evening edition used to fall between the two. See **Same-day freshness** below.

## v2.1.4 (2026-12-22)

**A community section in the MCP directory, with automatic checks instead of a manual queue.**

- **Built by the community:** a submission that passes the checks is listed at once; one that fails is not stored, and the form says what to fix.
- **Checks** (`lib/mcps/checks.ts`): the package, image or URL has to appear in the repository's own README, exist, belong to the same owner and have no malware report in OSV; plain launchers only; no hidden instructions; no verified server's name.
- **Every day** a cron job repeats them and takes off what stopped passing.

Report: [`docs/release/v2.1.4/release-report.md`](./docs/release/v2.1.4/release-report.md).

## v2.1.3 (2026-12-22)

**More MCP servers tested, in two clients, and two fixes.**

- **Tested by Promptea:** 13 of the 20 servers, in Claude Code and Codex CLI, up from 9 in Claude Code ([record](./docs/release/v2.1.3/mcp-tests.md), `scripts/release/mcp-clients.mjs`).
- **Dictation:** cancelling while the browser asks for permission no longer opens the microphone.
- **MCP Lab on tablets:** the blocks column no longer covers the preview.

Report: [`docs/release/v2.1.3/release-report.md`](./docs/release/v2.1.3/release-report.md).

## v2.1.2 (2026-12-22)

**API prices for every model, a December model pass, more Resources and a polish of the MCP Hub.**

- **API pricing** (`/[lang]/models/pricing`): what each current model costs per million tokens, from `lib/modelPrices.ts`, each with its official source and date.
- **Models:** Claude Opus 5.6, Claude Sonnet 5.6, Gemini Helium, GPT-6.1 Terra and Doubao Seed 2.2 Turbo ([`models-verification.md`](./docs/release/v2.1.2/models-verification.md)).
- **Resources:** three guides and six glossary terms, in four languages, and `ItemList` structured data on the hubs.
- **MCP Hub:** structured data, similar servers and learning links on every server page.

Report: [`docs/release/v2.1.2/release-report.md`](./docs/release/v2.1.2/release-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

## v2.1.1 (2026-12-15)

**MCP Lab, a deeper MCP directory, an easier home, MCP in Resources and a model lifecycle pass.** One PR in seven parts.

- **MCP Lab** (`/[lang]/mcps/new`): the creator is now a canvas of blocks with drag and drop, a card per tool and a live panel with the code, the config and a sample run.
- **MCP directory:** a "What is an MCP?" walkthrough, 20 seed servers, Gemini CLI and ChatGPT as clients, and compatibility per client in three levels, with nine servers tested in Claude Code ([`mcp-tests.md`](./docs/release/v2.1.1/mcp-tests.md)).
- **Home:** "Want an easy start?" with voice dictation. New tagline: "Your daily hub of AI tools".
- **Resources:** the guide "MCP explained" and five MCP glossary terms, in four languages.
- **Models:** GPT-6.3 Astra, GPT-6.2 Sol, Gemini 4 Neon, Qwen4 Max, GLM-5.4 and MiniMax-M4, plus a lifecycle pass against official pages on 2026-12-15 ([`models-verification.md`](./docs/release/v2.1.1/models-verification.md)).
- **Blog → X through Buffer:** implemented and off (`BLOG_X_AUTOPOST`).
- **Costs:** nothing new reads or writes Firestore. See [`docs/release/v2.1.1/costs.md`](./docs/release/v2.1.1/costs.md).

Report: [`docs/release/v2.1.1/release-report.md`](./docs/release/v2.1.1/release-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

## v2.0.0 (2026-12-09)

**Promptea grew past "analyze a prompt": a hub home, an icon sidebar, one "Pure Glass" theme, a Customize panel and Flow v2.** One PR.

- **Pure Glass**, the only theme: dark greyscale with translucent glass, a moving backdrop with bubbles, a custom cursor, smooth scroll, scroll reveals and magnetic hover, all off under `prefers-reduced-motion`. The stylesheets of Aqua, Metro and Glass stay in `app/styles/legacy/` but cannot be reached; their components were removed.
- **A new logo:** a thinner lowercase wordmark and an animated SVG mascot that turns through the eight colours of the approved palette (`lib/brand/palette.ts`); whatever the pointer is on takes one of them.
- **The home is a hub** of functions with radiating dots, from `lib/functions.ts`; the navigation is the icon sidebar, and the footer is the sitemap. Every section was restyled.
- **Flow v2:** gates per branch, reorder and edit, regenerate or split one step (its own daily limit), 6 examples linked from the guides, the Library's Flows tab, and exports to Claude Code, Codex and Orca (experimental).
- **SEO/GEO:** How It Works has a part per function; llms.txt and the JSON-LD list every function; every function stays a path, not a subdomain.

Report: [`docs/release/v2.0.0/release-report.md`](./docs/release/v2.0.0/release-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

## v1.9.3 (2026-12-02)

**The Agent-Ready score comes in two parts.** One PR.

- **Core signals (52 points):** standards the web has used for years — readable HTML, meta tags, schema.org, Open Graph, robots.txt, a sitemap.
- **Emerging signals (48 points):** conventions written for agents since 2023 — markdown for agents, llms.txt, MCP, WebMCP, Agent Skills, API and AI catalogs, AI-bot rules, Content-Signal.
- Each part is scored 0–100; the total is unchanged. vercel.com's 83 reads as 97 core and 67 emerging: solid basics, early adoption still missing. Shown in the result, the findings, the PDF report and its summary, MCP and the reference section.

Report: [`docs/release/v1.9.3/release-report.md`](./docs/release/v1.9.3/release-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

## v1.9.2 (2026-12-02)

**Agent-Ready's person view draws the site again, broader suggested sites, and Firestore guarded on every public route.** One PR.

- **The person's side shows the site:** live when the site allows framing; otherwise its own HTML, drawn without JavaScript in a fully sandboxed frame. It comes from the scan's response, or from `GET /api/agent-ready/preview/<session id>` for an audit opened later (same-origin only, rate-limited, cached). An outline only for app shells.
- **Suggested sites:** `promptea.me`, `vercel.com`, `eterlab.co`, `developers.cloudflare.com`, `stripe.com`. They span the scale: a third party near 100 is what makes Promptea's own 100 credible.
- **An open result follows its session cheaply:** a field-masked peek (under 1 KB) that backs off from 8 s to 60 s and stops after 15 min without a change. Before, it read the whole session every 8 s, with no end.
- **Public writes gated** (`lib/publicWrite.ts`): bots skip, and a client is capped per minute on telemetry, feedback, the model matcher and unsubscribe.
- **Guard rails:** `lib/__tests__/firestore.guards.test.ts` fails the suite when a route touches Firestore with nothing in front of it, or a page reads full AI Daily stories.

Report and the owner's steps: [`docs/release/v1.9.2/release-report.md`](./docs/release/v1.9.2/release-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

## v1.9.1 (2026-11-28)

**Agent-Ready as one journey, an executive report you save as a PDF, and what production showed after v1.9.0.** One PR per topic; the release went last.

- **Agent-Ready, redone** (lkl03/promptea#72): the scan fills a ring of 21 checks that becomes the score; the live site and what an agent reads share one stage with a lens between them; findings are one-line cards; a terminal closes the journey. Same function and data, no new dependency (JS +3 KB, CSS +3 KB).
- **Executive report** (lkl03/promptea#73): `/[lang]/agent-ready/report`, a printable sheet saved as a PDF from the browser. The summary is written by Claude behind the spend cap from derived facts only, and by rules whenever AI is not available.
- **On the home page** (lkl03/promptea#74): Agent-Ready has a block of its own, with the frame its walkthrough video goes in.
- **From production** (lkl03/promptea#70): the MCP Server Card at `/.well-known/mcp/server-card.json`, an Agent Skills index, WebMCP on the home form, decorative images no longer counted as missing alt text, a markdown twin of the AI Daily index, and a 404 fixed for markdown requests to `/blog/tech` and `/blog/weekly`.
- **Fixed** (lkl03/promptea#69): the home page kept scrolling about 2,300 px past the footer.
- **Operations** (lkl03/promptea#71): the steps for a Firestore TTL policy, documented and not applied.

Report, what was not verified and the owner's steps: [`docs/release/v1.9.1/release-report.md`](./docs/release/v1.9.1/release-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

## v1.9.0 (2026-11-27)

**Agent-Ready, Promptea's MCP server, and Promptea itself easier for agents to read.** Built as stacked PRs by topic; the release went last.

- **Agent-Ready** (`/[lang]/agent-ready`, lkl03/promptea#64): a drag-and-drop canvas, the scan drawn live, a score out of 100, the page next to what an agent reads from it, and a findings board whose order becomes the fix plan. In all four languages and the three themes.
- **The engine** (lkl03/promptea#61): 21 deterministic checks weighted toward what agents demonstrably use (text without JavaScript, markdown, structured data, APIs and MCP; `llms.txt` is worth 3 of 100), behind an SSRF-safe fetcher.
- **Sessions** (lkl03/promptea#62): each audit is saved for 14 days under an unguessable id, with no personal data.
- **MCP server** (lkl03/promptea#63): `/api/mcp/<session id>`. The owner's coding agent reads the audit, gets each fix with code and an acceptance check, marks progress and re-scans. See "Agent-Ready and the MCP server".
- **Promptea for agents** (lkl03/promptea#60): markdown by `Accept` negotiation, `Link` headers, Content Signals in `robots.txt`, an API catalog, and markdown twins for the three prompt tools.

Report and owner's steps: [`docs/release/v1.9.0/release-report.md`](./docs/release/v1.9.0/release-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

_Previous update: v1.8.9 (2026-11-22) — Prompt flow, Claude behind a hard spend cap, and the fixes from a review of v1.8.8._

## v1.8.7 (2026-11-16)

**Simplified Chinese (`/zh`) as a fourth language, Promptea's own X feed, a newsletter card every visitor sees, and an analysis of each model on Benchmarks.**
- **`/zh`** for readers in mainland China (`zh`, `zh-CN`, `zh-SG`, `zh-Hans`); Traditional Chinese browsers go to `/en`.
- Translated: the interface, the analyzer and "Find the best AI" (engine 2.5.0 reads prompts written in Chinese from any interface), the 11 model pages (DeepSeek, Kimi, Qwen, GLM, MiniMax and Doubao first), landings, glossary, prompt packs, static pages and 13 of 64 guides. The rest is shown in English with a notice and a canonical to the original.
- Chinese typography uses the system's fonts (no CJK web font), and share images stay in Latin script (`next/og` has no CJK font).
- The translations were written by AI: the native review package is [`docs/i18n/zh-review.md`](./docs/i18n/zh-review.md).
- The X card is rendered by our server from Buffer, with no third-party script (see "X feed").
- The newsletter card's rules are in "Sign-up prompts on the site" (under "Promptea Weekly").
- Benchmarks open a per-model analysis and compare up to four models.

Evidence and the owner's open items: [`docs/release/v1.8.7/qa-report.md`](./docs/release/v1.8.7/qa-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

## v1.8.5 (2026-11-13)

**The owner's open items from the v1.8.4 QA.** Next.js 16.4.6 closes four critical security advisories (released on its own, #43); Aqua's accent becomes `#0061cc` so buttons, links and badges pass WCAG AA; two new guides (customer feedback analysis, proposals and RFP responses) in the three languages; `resend` is updated; the benchmarks JSON-LD passes Google's Rich Results Test; and the AI Daily Tech routine exists, disabled until its network access, secret and validation run are done (see "AI Daily Tech" below). Report and the owner's remaining steps: [`docs/release/v1.8.5/report.md`](./docs/release/v1.8.5/report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

_Previous update: v1.8.4 (2026-11-13) — final QA after v1.8.3, with its fixes._

## v1.8.4 (2026-11-13)

**Final QA after v1.8.3, with its fixes.** The scrollable prompt boxes on guides, model pages, the glossary and the six prompt packs can be scrolled from the keyboard; the AI Daily Tech index stays out of search engines, the sitemap and `llms.txt` until its first story; the model registry adds Claude Fable 5.2, Gemini 4 Argon and Gemini 4 Carbon, checked against each provider's documentation; `zod` is updated. Evidence and the owner's open decisions: [`docs/release/v1.8.4/qa-report.md`](./docs/release/v1.8.4/qa-report.md). Details in [CHANGELOG.md](./CHANGELOG.md).

_Previous update: v1.8.3 (2026-11-11) — AI Daily Tech, a verified source registry, and a full QA pass._

## v1.8.3 (2026-11-11)

**AI Daily Tech, a verified source registry, and a full QA pass.** AI Daily gains a second section, **Tech** (`/[lang]/blog/tech`): one technology story a day for people who build with AI — cloud and hosting platforms, web frameworks and runtimes, developer tools, hardware — under the same sourcing and same-day rules as the AI story, with its own RSS feed and a "Tech this week" block in the weekly digest. The sources both editions read are a registry in code (`lib/blog/sources.ts`: 140 sources in three tiers, every URL fetched and verified), explained to readers at `/[lang]/sources`. The release also carries the QA of v1.8.0–v1.8.2 and its fixes: the home page and most pages are now prerendered (they were rendered on every request), the X feed card no longer shows a third party's error, the analysis endpoints are rate-limited, and baseline security headers are set. Evidence: [`docs/release/v1.8.3/qa-report.md`](./docs/release/v1.8.3/qa-report.md). **The Tech routine is external and has to be created once** — see "AI Daily Tech" below. Details in [CHANGELOG.md](./CHANGELOG.md).

_Previous update: v1.8.2 (2026-11-11) — Brazilian Portuguese (`/pt`) as a third language._

## v1.8.2 (2026-11-11)

**Brazilian Portuguese (`/pt`) as a third language.** One list of locales (`lib/domain.ts` `LANGS`) drives routes, the proxy, hreflang (`pt-BR` + `pt`), the sitemap, `llms.txt` and the markdown twins. The interface, the static pages (how it works, about, methodology, privacy), the glossary, the model pages, the landings and the prompt packs are translated. The analysis engine (2.4.0) answers in Portuguese and reads prompts written in Portuguese from any interface. Content that has no Portuguese version says so instead of pretending: AI Daily and the weekly digest are shown in English under `/pt` (canonical → the English original), the newsletter form offers its two editions, a guide is read in English until it is translated, and image prompts are composed in English around the user's own words. Translations were written by AI: a native review is recommended (`docs/i18n/pt-glossary.md` fixes the terminology). Details in [CHANGELOG.md](./CHANGELOG.md).

_Previous update: v1.8.1 (2026-11-10) — the visual defects of v1.8.0 fixed, a rebuilt home page, one header for every page and the "How Promptea works" page._

## v1.8.1 (2026-11-10)

**The visual defects of v1.8.0 fixed (the Benchmarks ranking overlap first), a home page rebuilt to explain itself in five seconds, one header for every page, a "How Promptea works" page that keeps the SEO content the home used to carry, a first-visit newsletter card, a more visible ambient background, and a full QA pass.** Details in [CHANGELOG.md](./CHANGELOG.md); evidence and what could not be verified in [`docs/release/v1.8.1/qa-report.md`](./docs/release/v1.8.1/qa-report.md).

_Previous update: v1.8.0 (2026-11-09) — prompt engine 2.3.0 (before → after score, provider failover, optional judge), Benchmarks with charts, prompt library and share card, SEO/GEO (llms.txt, JSON-LD on every page, `npm run seo:check`)._

## How it works

```text
Improve Prompt:   prompt entry → analysis → adaptive refinement → explanation → copy/reuse → feedback
Find the Best AI: prompt entry → signal extraction → deterministic scoring → recommendation → handoff to Improve
```

1. **Deterministic engine** (`lib/engine/`) — always runs, no network. Normalizes the input, classifies the real task (even when the selected purpose is imperfect), lints for risks (missing context, format, constraints, injection-like content), scores six dimensions, and builds an optimized prompt whose SHAPE matches the request (`lib/engine/shapes.ts`): short asks stay short and natural, repo/agent tasks get objective/steps/validation structure, data prompts get schema+rules, image requests get a finished, paste-ready image prompt written by `lib/engine/imagePrompt.ts` (explicit details kept verbatim, missing art direction resolved coherently for the medium) — no fixed template, no metadata header. Since v1.6.0 the shape is also **model-specific**: the selected model's prompting profile (`lib/engine/modelProfiles.ts`, one per documented guidance difference, each citing its first-party source) decides how short prompts handle missing details, how agent/repo work is specified, where attached context goes, and model-directed closing lines. Already-strong prompts are returned with minimal or no edits. Re-analysis is idempotent by core extraction, not by a header signature.
2. **Adaptive refiner** (`lib/refine/`, optional) — when `GROQ_API_KEY` and/or `ANTHROPIC_API_KEY` is set, the deterministic baseline is refined by an LLM using a strategy selected from the prompt itself (15 strategies: message polish, long-form writing, summarization, translation, tutoring, coding, debugging/review, agent/repo workflow, data/JSON schema, research, marketing, image generation, brainstorming, planning, general) plus the target model's prompting rules. The response must pass:
   - Zod schema validation (strict JSON contract),
   - a quality gate (protected literals preserved verbatim — URLs, paths, code spans, versions, amounts; language preserved; requested format retained; not answering the task; no leakage; bounded verbosity; image prompts free of placeholders, "specify the mood" advice, keyword spam, and contradictions; no reasoning or re-check scaffolding added for Claude Opus 5.6 / Fable 5.2),
   - with one bounded repair attempt. Providers (`lib/llm/providers.ts`) are tried in `REFINER_PROVIDERS` order (default Groq `llama-3.3-70b-versatile`, then Claude Haiku 5.5 via the Anthropic SDK with the static system prompt prompt-cached); a timeout, 429, 5xx/529, auth error or empty body fails over to the next one. Any failure (timeout, rate limit, invalid key, bad JSON, schema mismatch, unsafe output…) falls back to the deterministic result with a typed reason — the analyzer can never break because an external provider did.
3. Long inputs are budgeted deliberately: the beginning, requirement-looking lines, and the ending survive; elisions are marked. The most important part of a long prompt is never silently truncated.
4. **Deterministic matcher** (`lib/matcher/`, powers Find the Best AI) — a versioned rubric of independently testable signals accumulates weighted evidence per category (coding agent, research, long context, multimodal, strict data, creative, translation…); candidates from the verified model registry are scored against that evidence with hard capability gates; confidence and ties are explicit. The ranking is 100% deterministic application code — no LLM chooses or reorders results — and every reason cites a signal actually detected in the submitted prompt. `Claude Code`/`Codex`/`Gemini CLI` are recommended as *interaction environments* when repo signals warrant it, never conflated with chat models.
5. **Voice input** (`components/voice/`, `POST /api/transcribe`) — browser MediaRecorder → server-side Groq Whisper (`whisper-large-v3-turbo` by default, `GROQ_TRANSCRIPTION_MODEL` to override). Transcripts always pass through an editable review step; audio is never stored or logged.

## AI Daily

A bilingual editorial section with two reader-facing sections, each with its own index and feed: **AI** — what actually happened in AI — at `/[lang]/blog`, and **Tech** (v1.8.3) — one technology story a day, tied to AI or software development — at `/[lang]/blog/tech`. Articles of both live at `/[lang]/blog/[slug]`.

**Editions and cadence.** Five editions, fixed in `lib/domain.ts` (`BLOG_EDITIONS`): `daily` and `daily-morning` (the AI stories of a day), `tech-daily` (the Tech story, v1.8.3), `weekly-recap` (Saturday — the week in review) and `week-ahead` (Sunday — what to watch). `STORY_EDITIONS` (`daily`, `daily-morning`, `tech-daily`) are single same-day stories; `WEEKLY_EDITIONS` carry a range; `SECTION_OF_EDITION` says which section an edition is listed in. The weekly editions carry the range they cover (`coveredFrom`/`coveredTo`, computed by `recapWindow`/`weekAheadWindow`); the recap looks back over the preceding Sunday→Saturday, the look-ahead forward over Sunday→Saturday. Document ids and idempotency keys are keyed **per edition** (`editionDocId`, `editionIdempotencyKey`, prefixes in `EDITION_KEY_PREFIX`), not by date alone — so a Saturday can carry both the weekly recap and a breaking daily story without either overwriting the other, while a re-run of the *same* edition on the same date still resolves to the same document.

**Storage and serving.** Articles live in Firestore (collection `blog_posts`), one document per editorial day *and edition*, each carrying both locales. Pages read through `lib/blog/server.ts` (server-only) and are ISR-cached (`revalidate = 300`). Every read is wrapped so a Firestore outage degrades to an empty section instead of a broken route or a failed build.

**Editorial methodology.** Each run surveys the last 24 hours of AI news, ranks candidates by importance and reader relevance, and selects at most one. Categories and importance levels are fixed in `lib/domain.ts` (`BLOG_CATEGORIES`, `BLOG_IMPORTANCE`) — the routine classifies, it does not invent taxonomy. Both locales are written from the same verified facts; the Spanish version is not a machine translation of the English one. The byline is always `Promptea Editorial` — never a fabricated human name.

**Source verification.** A story needs at least one *primary* source: the company's own announcement, paper, filing, or official documentation. Secondary sources add context and are never the sole basis for a claim. Each source is stored with title, publisher, URL, type, primary flag, and access timestamp, and is rendered on the article. A single-source story is allowed only with an explicit `singleSourceJustification`, which is shown to the reader.

**Same-day freshness.** The *event* date is tracked separately from the publication timestamp precisely so it can be checked: `eventDate` must equal today in `America/Argentina/Buenos_Aires` (`EDITORIAL_TIMEZONE`, `lib/blog/dates.ts`), and the publish endpoint rejects anything else, apart from the morning window below. If the publication timestamp were the only date, a delayed or re-run publication would silently pass yesterday's news off as today's. Nothing eligible means nothing is published — an empty day is a valid outcome, not a failure. A post-dated event is refused for every edition, always.

**The morning window (v2.1.5, Mondays since v2.1.8).** The `daily-morning` edition also takes an event from the evening before, from 20:00 (`MORNING_WINDOW_START_HOUR`), because the evening edition has already run by then. The payload must carry `eventAt`, the time of the event with its offset; without it, or before 20:00, the endpoint answers `stale_event`. On a Monday it takes any event of Sunday, with or without `eventAt`, because Sunday's evening edition is the week-ahead. `eventDate` stays the real day and the page shows it next to the publication date. The document id and the idempotency key use the morning the story runs (`morningEditionDay`, `payloadKeyDay`), and so does the newsletter (`editionDayOf`).

**Backdating (the one override, and it is disclosed).** A `daily` story about an earlier event can be published, but only deliberately: the payload must set `allowBackdate` **and** carry a non-empty `backdateReason`, and the event may be at most `MAX_BACKDATE_DAYS` (14) days old — beyond that `checkFreshness` returns `backdate_too_old`. The reason, the event date and the publication date are all rendered on the article, so a late story is never passed off as same-day news. Weekly editions cannot be backdated at all: they are dated the day they run, so their event date must be exactly today. **The automated routine must never set `allowBackdate`** — it stays a same-day publisher, and the override exists for a human deciding, on the record, that a late-surfacing story is worth running.

**Index filtering.** `lib/blog/filters.ts` is pure and Firestore-free: `parseFilters` reads the query string, `applyFilters` runs full-text search over headline, deck and tags (accent- and case-insensitive) plus company, edition, category and event-date-range filters and newest/oldest sorting, and `collectCompanies`/`collectCategories`/`paginate` build the facets and pages. The index renders it as a plain `GET` form on purpose: filter state lives entirely in the URL, so every filtered view is shareable, bookmarkable and crawlable, back/forward behaves, and the whole thing works with JavaScript disabled — none of which holds for client-side state. The trade-off is duplicate-content risk, so a request carrying any filter parameter is served `noindex, follow` with its canonical pointing at the clean index; the clean index and every article stay fully indexable.

**The automated routine.** A scheduled Claude Code routine researches, verifies, writes both locales, and `POST`s the payload to `/api/internal/blog/publish`. The request is signed with HMAC-SHA256 over the raw body together with a timestamp and a nonce; the server rejects signatures outside a ±5-minute window, replayed nonces, and oversized payloads. The Firestore document id is derived from the editorial date and edition, and creation runs in a transaction, so a retried run reports `ALREADY_PUBLISHED` instead of creating a duplicate. Every execution writes one typed outcome to `blog_runs`.

**Why the routine has no Firebase credentials.** It holds only `BLOG_PUBLISH_SECRET`, which can do exactly one thing: submit a publish payload the server validates. A leaked publish secret cannot read telemetry or app feedback, cannot delete anything, and cannot touch any other collection. `FIREBASE_SERVICE_ACCOUNT_BASE64` stays on the server only.

**Manual publish and corrections.** If the routine fails, an administrator can publish by hand: build the same payload and send a signed request (any short script that computes the HMAC with `BLOG_PUBLISH_SECRET` works — the signed endpoint is deliberately the only write path). To fix a published article, issue a correction rather than editing silently: the post moves to `corrected` and carries a `{ note, correctedAt }` block rendered on the page. To pull an article, set its status to `archived` — it leaves the index, the sitemap, and the feeds, and its URL stops resolving.

**Run outcomes** (recorded in `blog_runs`):

| Outcome | Meaning | Action |
| --- | --- | --- |
| `PUBLISHED` | Today's article was created. | None. |
| `ALREADY_PUBLISHED` | Today's article already existed; this run was a retry or duplicate. | None — the idempotency guard working as designed. |
| `NO_ELIGIBLE_STORY` | Nothing cleared the same-day and importance bar. | None. A quiet day is expected. |
| `RESEARCH_FAILED` | The research step could not gather usable candidates. | Check the routine's network and tool access, then re-run. |
| `VERIFICATION_FAILED` | A candidate was found but its sources or event date did not hold up. | Correct behaviour — inspect the run log. Publish manually only if you can verify the story yourself. |
| `PUBLICATION_FAILED` | The payload was rejected or the write failed (bad signature, clock skew, oversized payload, Firestore error). | Check that `BLOG_PUBLISH_SECRET` matches on both sides, that the routine host's clock is within ±5 minutes, and that Firestore is reachable; then re-run — retries are safe. |

### AI Daily Tech (v1.8.3)

Design and data model: [`docs/editorial/tech-daily-design.md`](./docs/editorial/tech-daily-design.md).

- **What it is.** Edition `tech-daily`: at most one story a day, stored in its own document (`ai-tech_<date>`) next to that day's AI stories. Categories added for it (usable by any edition): `cloud`, `web-platform`, `hardware`.
- **Where it shows.** `/[lang]/blog/tech` (index, search, filters, pagination), `/[lang]/blog/tech/feed.xml`, the tabs AI | Tech | Weekly digest, the home page's "Latest in AI Daily" (the lead is always an AI story; at most one Tech story in the row — `lib/blog/latest.ts`), the news marquee, the weekly digest's "Tech this week" block, the sitemap, `llms.txt` and the markdown twins. Under `/pt` and `/zh` it is shown in English with a notice, canonical → `/en/blog/tech`.
- **Sources.** `lib/blog/sources.ts` is the curated registry (Tier 1 primary, Tier 2 trusted press, Tier 3 discovery only), explained to readers at `/[lang]/sources` and to maintainers in [`docs/editorial/sources.md`](./docs/editorial/sources.md). `node scripts/editorial/verify-sources.mjs` fetches every URL and rewrites [`docs/editorial/sources-verification.md`](./docs/editorial/sources-verification.md); a source that cannot be verified is not added.
- **The routine (v1.8.5).** "Promptea AI Daily Tech" exists, **disabled**: `trig_016d8RWXCJbYzCYrzKKqfmAc` (https://claude.ai/code/routines/trig_016d8RWXCJbYzCYrzKKqfmAc), cron `0 15 * * *` (12:00 in Buenos Aires), the same model, environment, repository and tools as the AI Daily routines, no connectors. Its instructions are the prompt from [`docs/editorial/tech-daily-routine.md`](./docs/editorial/tech-daily-routine.md) behind a short setup block: a placeholder for the **same** `BLOG_PUBLISH_SECRET` the AI Daily routines carry in their instructions (no new Vercel variable, no Firebase credentials) and a `VALIDATION MODE` switch that only allows `dryRun` requests. Before enabling it: allow the 85 Tech source hosts the shared cloud environment does not reach yet ([`docs/editorial/tech-routine-domains-to-allow.txt`](./docs/editorial/tech-routine-domains-to-allow.txt)), paste the secret, run it once in validation mode, then remove the validation block and enable it. Step by step and what was verified: [`docs/editorial/tech-daily-routine-status.md`](./docs/editorial/tech-daily-routine-status.md).
  Until it publishes, `/blog/tech` shows its empty state, the home shows no "Tech" button and the digest has no Tech block.
- **Reviewing it locally.** `BLOG_DEV_FIXTURE=1` includes four clearly fictitious Tech stories.

## Promptea Weekly (newsletter)

A weekly email digest of AI Daily. Since v1.7.0 every published edition lives in AI Daily's "Weekly digest" section: `/[lang]/blog/weekly` (archive) and `/[lang]/blog/weekly/<Monday>` (one shareable page per edition); the old `/[lang]/weekly` permanently redirects there. It never researches or claims anything new: every story is a published AI Daily article, ranked by importance and date (`lib/newsletter/compose.ts`).

**Week and edition.** An edition is sent on a Monday (editorial timezone) and covers the preceding Sunday→Saturday. Its id is `promptea-weekly_<Monday>` (`lib/newsletter/dates.ts`), so every run in the same week resolves to the same edition; once stored, the edition's content never changes between retries. A week with no eligible story produces no edition and no email.

**Run endpoint.** `POST /api/internal/newsletter/run`, HMAC-SHA256-signed exactly like the AI Daily publish endpoint (`x-promptea-timestamp`, `x-promptea-nonce`, `x-promptea-signature` over `${timestamp}.${nonce}.${rawBody}`, ±5 min window, nonce replay rejected) with `NEWSLETTER_SEND_SECRET`. Body: `{"mode":"dry_run"|"publish"|"test"|"live"}` (`"date":"YYYY-MM-DD"` selects another week in `dry_run`/`publish`/`test`, never in `live`). The caller holds only that secret; Firebase and Resend credentials stay on the server.

| Mode | What it does | Needs |
| --- | --- | --- |
| `dry_run` | Builds and validates the edition, counts active subscribers per language. Stores nothing, sends nothing. | — |
| `publish` | (v1.7.0) Stores the week's edition as **published** so it appears in the Weekly digest. Never reads subscribers, never calls Resend. Idempotent (`ALREADY_PUBLISHED`); refuses weeks that have not closed (`WEEK_NOT_CLOSED`). A later `live` run mails exactly what was published. | — |
| `test` | Sends a `[TEST]` copy (alternating ES/EN) to `NEWSLETTER_TEST_RECIPIENTS` only. Stores nothing. | `RESEND_API_KEY`, valid sender, test recipients |
| `live` | Stores the edition (visible in the Weekly digest), sends a canary copy to the test recipients, then every active subscriber in their language. | all of the above **and** `NEWSLETTER_DELIVERY_ENABLED=true` |

**Idempotency.** Each recipient is claimed in `newsletter_deliveries/{editionId}__{subscriberId}` inside a Firestore transaction before the send, and the Resend call carries the same key as its idempotency key (Resend de-duplicates for 24 h). A retry skips everyone already sent, re-tries transient failures, never retries permanent refusals, and never re-sends a claim older than the idempotency window. Sending is time-budgeted (45 s per call); a large list finishes over several calls (`PARTIAL` → call again).

**Outcomes** (returned and recorded in `newsletter_runs`, counts only — never an address): `DRY_RUN_OK`, `PUBLISHED`, `ALREADY_PUBLISHED`, `WEEK_NOT_CLOSED`, `TEST_SENT`, `SENT`, `PARTIAL`, `ALREADY_SENT`, `NO_CONTENT`, `NO_SUBSCRIBERS`, `DELIVERY_DISABLED`, `CONFIG_ERROR`, `CANARY_FAILED`, `INVALID_EDITION`, `STORAGE_ERROR`. Configuration problems are reported before anything is sent — never a partial send.

**Sign-up prompts on the site (v1.8.7 rules).** One controller (`components/newsletter/NewsletterNudges.tsx`); the rules are pure and tested in `lib/newsletter/prompts.ts`:

- **The card** — "Join our newsletter" / "Unite a nuestro newsletter" / "Junte-se à nossa newsletter" / "订阅我们的邮件通讯", one line of value, the form and a close button — appears **already open 5 s after entering**, bottom-right with safe-area insets, on every public page (AI Daily included). It is non-blocking: no backdrop, it never takes the focus, Esc or its X close it, and it is fixed and out of flow (no layout shift).
- **Who gets it**: any visitor who has not said "no". Closing it leaves the pill and pauses the card for **7 days**; closing the pill hides both for 7 days; the AI Daily exit-intent modal shares that pause; **subscribed = never again**. (Until v1.8.6 it opened once per browser, ever.)
- **Never over a control**: the full card when its corner is clear, the one-row compact card when only that fits (phones always), otherwise it waits until the visitor scrolls the control away. Text boxes, primary buttons and footer links count everywhere; every control counts on phones and on the analyzer / best-ai, where the card also collapses to the pill as soon as the visitor starts typing (it never sits on the results).
- **Never stacked**: hidden while an in-page form is on screen (the home side card, the AI Daily dock on desktop), while the AI Daily modal is open (which in turn never opens over the card), while typing or with the soft keyboard up.
- **Telemetry** (`app_events`, no address): `newsletter_prompt_impression` / `_open` / `_dismissed` / `_subscribed` with the surface (`card`, `pill`, `modal`, `dock`, `inline`).
- Check it with a real Chrome: `node scripts/release/newsletter-check.mjs --base=http://localhost:3181 --mock-subscribe` (pages × widths × stored states; read-only against anything that is not localhost).

**Unsubscribe.** Every email carries a per-subscriber link and `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers. `GET /api/newsletter/unsubscribe?token=…` shows a confirmation page in the subscriber's language; `POST` to the same URL is the RFC 8058 one-click endpoint mail clients call.

**The routine.** Claude Code cloud routine "Promptea Weekly newsletter", cron `0 12 * * 1` (Mondays 12:00 UTC = 09:00 America/Argentina/Buenos_Aires; Argentina has no DST). It signs a `dry_run`, then `publish` (so the edition is visible even if delivery is off or fails), then `live` (repeating while `PARTIAL` makes progress), and reports the outcome. It holds only `NEWSLETTER_SEND_SECRET`; to change the time, edit the cron at https://claude.ai/code/routines.

**Setup, testing, go-live, and kill switch**
1. Vercel → Production: `NEWSLETTER_SEND_SECRET` (set), `RESEND_API_KEY` (set), `NEWSLETTER_FROM_ADDRESS` (set; must be on the Resend-verified `promptea.me` domain), **`NEWSLETTER_TEST_RECIPIENTS` (add: your own inbox)**, `NEWSLETTER_DELIVERY_ENABLED` (keep `false` until step 3). Redeploy after changing env vars.
2. Test without mailing subscribers: sign a `{"mode":"dry_run"}` call, then `{"mode":"test"}` — only the test recipients receive a `[TEST]` copy. Check both languages, links, and the unsubscribe footer.
3. Go live: set `NEWSLETTER_DELIVERY_ENABLED=true` and redeploy. The next Monday run sends; confirm with the routine's report (`STATUS: SENT`), the latest `newsletter_runs` document, and the Resend dashboard.
4. Backfill / audit: `npm run weekly:backfill` reports every edition a live run actually delivered and whether it is public; `npm run weekly:backfill -- --write` repairs a delivered edition whose status is not public. It never regenerates content and never sends.
5. Kill switch: set `NEWSLETTER_DELIVERY_ENABLED=false` (and redeploy) — live runs return `DELIVERY_DISABLED` before sending anything. To stop the schedule itself, disable the routine at https://claude.ai/code/routines. Removing `NEWSLETTER_SEND_SECRET` makes the endpoint refuse every call (503).

## Agent-Ready and the MCP server (v1.9.0)

`lib/agentReady/` audits a site for AI-agent readiness without any LLM.

1. **Fetch** (`net/safeFetch.ts`, `collect.ts`): 12 GETs at most, all through one SSRF-safe door — http/https on default ports, no credentials, the host resolved once, every address required to be public, the socket opened to the vetted address, redirects re-vetted, byte and time caps.
2. **Check** (`checks.ts`, `weights.ts`): 21 pure checks in six categories that add up to 100.
3. **Fix** (`fixes.ts`): one static recipe per check, for Next.js App Router and a generic stack, with an acceptance command. Only the vetted origin is interpolated.
4. **Save** (`session.ts`, `store.ts`): `agent_audits/{id}` in Firestore — a 128-bit id, 14 days, no IP or user agent. `agent_audit_quota/*` holds the daily scan counts (hashed IP). Both carry `expiresAt` for a TTL policy; expiry is also checked on read.
5. **Serve to agents** (`mcp.ts`, `app/api/mcp/[session]/route.ts`): a stateless Streamable HTTP MCP server per session with `get_audit`, `list_fixes`, `get_fix`, `mark_fix_done` and `recheck`. The session id in the URL is the credential; no tool takes a URL. Nothing from the audited page's text leaves through MCP.

Connect a coding agent: `claude mcp add --transport http promptea-audit https://www.promptea.me/api/mcp/<session id>`. Discovery: `/api/mcp/server-card`, `/.well-known/mcp/server-card.json` (v1.9.1), `/.well-known/ard.json` and the Agent Skills index at `/.well-known/agent-skills/index.json` (v1.9.1).

**v1.9.1 — the interface and the report.** The result is one journey (`components/agentReady/`): `StageRail` (five steps), `ScoreStage` + `ScoreRing` (the scan and the score in one block; geometry in `lib/agentReady/ring.ts`), `DualView` (two readers, one stage, a lens), `FindingsBoard` (one-line cards, `@dnd-kit`), `ConnectAgent` (a terminal). `ReportView` is the printable executive report at `/[lang]/agent-ready/report?s=<session id>`; its summary comes from `POST /api/agent-ready/report` (`lib/agentReady/report.ts` for the facts, the rules and the validation; `reportAi.ts` for the call to Claude). The model receives derived facts only, never the audited page's text. Checks for this section: `scripts/release/agent-ready-qa.mjs`, `agent-ready-report.mjs` and `agent-ready-shots.mjs` (local servers only: each runs a real scan).

**v1.9.2 — the person's view and the cost of following a result.** `lib/agentReady/preview.ts` picks the person's view (`live`, `render` or `schematic`) and turns a page's HTML into a script-free document for a `sandbox=""` frame. The scan's `done` event carries that render; `GET /api/agent-ready/preview/<id>` rebuilds it for a saved audit (same-origin, per-client and per-host limits, 10-minute cache). An open result follows its session through `GET /api/agent-ready/session/<id>?view=peek` (`SessionPeek`, a field-masked read), with the bounds in `SESSION_POLL`.

**v1.9.3 — the score in two parts.** `CHECK_TIER` (`lib/agentReady/weights.ts`) puts each check in `core` (52 points) or `emerging` (48), and `tierScores()` (`lib/agentReady/score.ts`) scores each part from the checks, so it is never stored and works for any saved audit. `components/agentReady/TierSplit.tsx` draws it in the result and the report; `reportFacts`, `ruleSummary` and MCP's `get_audit` / `recheck` carry it. `lib/__tests__/agentReady.tiers.test.ts` pins which check is in which part.

Without Firestore a scan still runs but is not saved (no "connect your agent" step). Outside production without credentials, sessions live in memory.

## MCP Hub (v2.1.0)

`lib/mcps/` holds the directory and the creator; `packages/promptea-mcp/` the local MCP package.

1. **Listing** (`seed.ts`, `cached.ts`, `filter.ts`): the 8 seed servers live in the code. Listed community entries come from Firestore `mcp_servers` through `unstable_cache` (1 hour, tag `mcp-directory`, at most 500, 11 fields). The pages are ISR; the browser filters and pages the cards, so a visit reads nothing. If the store fails, the seeds are still listed.
2. **Install config** (`install.ts`): one snippet per client, built from the entry. Environment variables are always placeholders.
3. **Submit** (`app/[lang]/mcps/submit`, `app/api/mcps/submit`): the visitor's browser reads README, package.json and LICENSE from GitHub (`github.ts`, `autofill.ts`); the server validates with zod (`schema.ts`), filters bots and rate-limits, runs the **checks** (`checks.ts`, v2.1.4) and publishes what passes, with daily caps counted in a transaction (`store.ts`, `mcp_submission_days`). The checks read four fixed hosts (raw.githubusercontent.com, registry.npmjs.org, pypi.org, api.osv.dev), never a URL typed in the form, and never install or run anything. They lower the risk; they do not prove that the code is safe, and the page says so. Community pages are `noindex` until a person verifies them.
4. **Daily re-check and moderation:** `GET /api/internal/mcps/recheck` (Vercel Cron, 09:00 UTC, Bearer `CRON_SECRET` or `MCP_REVIEW_SECRET`) repeats the checks on up to 60 entries: it lists a pending one that passes and takes off a listed one that fails. To take an entry down for good, set its `status` to `rejected` in Firestore (`mcp_servers`; the pages follow within the hour) or `POST {"id", "action": "reject"}` to `/api/internal/mcps/review` with `MCP_REVIEW_SECRET` (at once). `"action": "approve", "verified": true` marks one as verified by hand.
5. **Creator** (`creator/`): `spec.ts` (zod), `generate.ts` (the project files), `zip.ts` (a dependency-free zip writer, run in the browser) and `suggest.ts` (the optional Claude suggestions behind `POST /api/mcps/suggest`, quota `mcp_tools`).
6. **From a URL** (v2.2.0; `fromUrl/`, `creator/runtime/`, `creator/binding.ts`): `POST /api/mcps/from-url` reads the address a visitor pastes and proposes tools that already work. `inspect.ts` fetches robots.txt first, then the page and the site's own files (sitemap, feed, llms.txt, OpenAPI in JSON, MCP server card) through the Agent-Ready `safeFetch`, at most 16 requests and 30 seconds, as `PrompteaMcpLab/1.0`; `openapi.ts` keeps GET operations with no credentials; `report.ts` decides the tools, or the reason there is no server (robots.txt, login, block, JavaScript only). No AI, nothing stored; same-origin requests only, 4 a minute a visitor and 40 a minute in all. A tool with a `binding` is implemented in the download by `creator/runtime/site.ts` (shipped as `src/site.ts`): one site, no internal addresses, redirects by hand, robots.txt obeyed, 1.5 MB and 10 seconds an answer, no sign-in. After changing `runtime/parse.ts`, `runtime/site.ts` or `lib/agentReady/net/ip.ts`, run `npm run gen:mcp-runtime`; a test fails when the copy is stale. `MCP_LIVE=1 npx vitest run lib/__tests__/mcps.fromUrl.live.spec.ts` runs the whole path against real sites.

Local runs without Firestore keep submissions in memory (`MCP_STORE=memory`; refused on Vercel). `scripts/release/mcp-e2e.mjs` drives the listing, a detail page, the form with moderation and the creator in real Chrome against `next start`, without Firestore or AI keys, and `--shots=<dir>` takes the EN/ES desktop and mobile screenshots. `next start` keeps its data cache on disk: delete `.next/cache/fetch-cache` before a build whose screenshots must not show entries approved by an earlier run.

## Claude and the spend cap (v1.8.9)

`lib/ai/claude.ts` is the only code that calls the Claude API. Every call:
1. needs `ANTHROPIC_API_KEY` (server-only) and `AI_FEATURES_ENABLED` not off;
2. **reserves its worst case** in the ledger: every input byte priced as a cache-write token plus the full `max_tokens` of output (`lib/ai/pricing.ts`). One Firestore transaction checks the monthly stop (`AI_MONTHLY_BUDGET_USD` × `AI_BUDGET_SAFETY_RATIO`, $90 by default), the daily cap ($6) and the visitor's daily quota (12 flows / 40 rewrites, hashed IP); if any would be crossed, the call is not made and the feature falls back to the engine;
3. runs with no SDK retries, a timeout, a bounded `max_tokens`, JSON-schema output and the static system prompt marked for prompt caching;
4. **settles** with the real cost from `response.usage` (a refund of the difference). An HTTP error answer is refunded in full; a timeout keeps the reservation (Anthropic may have billed it). The ledger can only over-count.

Ledger: `ai_budget/{YYYY-MM}` (+ `days/{YYYY-MM-DD}`) and `ai_quota/{day}_{feature}_{clientHash}` (with `expiresAt` for a TTL policy). Read it with `GET /api/internal/ai/usage` (Bearer `ROUTINE_HEALTH_SECRET` or `CRON_SECRET`). Crawlers, automation and requests without an `Origin` header never reach Claude. Second barrier: a spend limit on the key's workspace in the Anthropic Console. Details and costs: [`docs/ops/ai-budget.md`](./docs/ops/ai-budget.md).

## Routine health and alert (v1.8.8)

Five routines publish Promptea's content, and between 26/10 and 9/11 the newsletter went three Mondays without mailing while nobody noticed. `lib/ops/routineHealth.ts` turns each routine's last output into a verdict:

| Key | Last output read from | Schedule (UTC) | Empty runs allowed |
| --- | --- | --- | --- |
| `daily` | newest `daily` story | Mon–Fri 23:00 | 2 |
| `morning` | newest `daily-morning` story | Mon–Fri 12:00 (optional slot) | 4 |
| `tech` | newest `tech-daily` story | every day 15:00 | 3 |
| `weekly` | newest `weekly-recap` / `week-ahead` | Sat and Sun 23:00 | 1 |
| `newsletter` | newest edition with `sentAt` (fully mailed) | Mon 12:00 | 0 |

A routine is **overdue** when more scheduled runs than allowed have passed (each with 3 h of grace) since its last output. `GET /api/internal/routines/health` (Bearer `ROUTINE_HEALTH_SECRET` or `CRON_SECRET`) returns the report and writes nothing. Vercel Cron calls `GET /api/internal/routines/alert` daily at 16:00 UTC (13:00 ART); if something is overdue it mails `ROUTINE_ALERT_TO` once per day (`ops_alerts/routine-health_<date>` makes a double fire harmless). `?dryRun=1` shows what would happen without sending. No new Firestore index is needed: both reads reuse existing queries.

**The optional slot (v2.1.7).** `morning` may end without a story (`NO_ELIGIBLE_STORY`), and the check reads published stories, not runs, so it cannot tell an empty run from a failed one. After more than 4 in a row the email says exactly that, without calling the routine late, and goes out only on days with a new run without a story (otherwise the route answers `no_new_runs`). The health report still lists it as overdue.

**Tweets (v2.1.6).** Monday to Saturday (Buenos Aires) the same cron asks Buffer, once, whether the X channel has a `scheduled` post due in the next 48 hours (`lib/ops/xSchedule.ts`). If there is none, the email says so, even when every routine is on time. If Buffer does not answer or answers 429, the email says "no se pudo revisar Buffer", which is not the same as "no tweets". The answer is kept for the day, so calling the route again (`?dryRun=1` included) does not spend another request, and does not see tweets added later that day.

## X feed (v1.8.7)

The X posts (the foot of the sidebar, from the static route `/api/x-feed`; and AI Daily's side column) is Promptea's own: the server fetches the account's posts, caches them for 6 hours (`FEED_REVALIDATE_SECONDS`, one upstream call per window for the whole site, 4 a day) and renders them as plain markup. The browser loads nothing from X or any third party — no script, image or frame — so the card is crawlable, works without JavaScript, has a fixed height (no layout shift). It replaced the Elfsight widget of v1.8.1–v1.8.6. Decision record (sources compared, costs, terms): [`docs/release/v1.8.7/x-feed-decision.md`](./docs/release/v1.8.7/x-feed-decision.md).

- **Sources** (`lib/social/server.ts`): Buffer (`BUFFER_API_KEY`: the posts Promptea sent through Buffer, with their link on X) → when it fails, the last good posts, up to 7 days old (v2.1.6) → X's public oEmbed JSON for a hand-kept list (`X_FEED_POST_URLS`) → none. With nothing to show, the card has one sentence and the "Follow us on X" button — never an error. Locally: `X_FEED_DEV_FIXTURE=1` (development only) shows clearly fictitious posts.
- **Quota (v2.1.6):** Buffer's free plan allows 1,000 requests every 30 days, shared by the site's key and every MCP connection of the account. Every request of the feed leaves one `[x-feed]` line in the Vercel logs, and the daily tweets check one `[x-schedule]` line. Cached functions that several bundles use go through `lib/cache/stable.ts`; its header explains why.
- **Sanitizing** (`lib/social/feed.ts`, tested in `lib/__tests__/xfeed.test.ts`): only x.com / twitter.com status links, rebuilt canonically; plain text (control and bidi characters removed, 600 characters at most), rendered as text; links are made from the text only for `https` URLs, `#hashtags` and `@mentions`, open in a new tab with `rel="noopener noreferrer nofollow"`; at most 10 posts, newest first; dates relative and localized.

## Tech

- Next.js (App Router) + React, Tailwind CSS v4
- Firebase Admin (Firestore) for telemetry + app feedback (optional in dev)
- Vitest (`npm test`) — engine, refine pipeline, matcher, registry, i18n parity, version sync, API contracts
- Theme: **Pure Glass**, the only one (dark greyscale, translucent glass, the eight-colour palette on hover). The pre-2.0 themes cannot be selected.
- Self-hosted fonts: Space Grotesk and Inter for the interface, JetBrains Mono for prompt blocks; Lora and Atkinson Hyperlegible are downloaded only when chosen in Customize.

## Local setup

```bash
npm ci
npm run dev        # http://localhost:3000
npm run lint       # eslint (clean)
npm run typecheck  # tsc --noEmit
npm test           # vitest
npm run build      # production build (works offline — fonts are local)
```

## Brand & release tooling

- `node scripts/brand/build-brand-assets.mjs` — regenerates every brand raster (wordmark light/dark, mascot, favicons, apple-touch, manifest and OG artwork) from `public/brand/promptea-logo-mascot-source.png`.
- `node scripts/release/audit.mjs --base=http://localhost:3182 [--shots] [--quick] [--out=dir]` — real-Chrome audit of 23 pages across 5 widths (1920, 1440, 1024, 768, 375) × themes × colour schemes: console/hydration errors, horizontal overflow, CLS, one `<h1>`, one canonical, and (with `--shots`) the feedback-modal fill and screenshots.
- v1.8.2 (zh: v1.8.7): `node scripts/release/i18n-qa.mjs --base=http://localhost:3181 [--shots=1] [--widths=1440,768,375] [--langs=zh,pt,es,en]` walks 23 pages in the four languages with a real Chrome. It checks overflow, clipped text, the four-option language switcher on one row, `<html lang>`, untranslated strings under `/pt` and `/zh`, and the analyzer with a prompt written in Portuguese and in Chinese. It also lists text with no Chinese under `/zh` for a human to look at. Localhost only.
- v1.8.3 QA (evidence in [`docs/release/v1.8.3/qa-report.md`](./docs/release/v1.8.3/qa-report.md)): `scripts/release/engine-qa.mjs` (localhost only: the engine through the API for the 8 purposes with a prompt written in zh, pt, es and en — language of the output, the same Portuguese and Chinese prompts from the other interfaces, idempotence), `scripts/release/sweep.mjs --match=/guides [--widths=1440,768,375]` (every sitemap URL of a family: overflow, clipped text, one `<h1>`, untranslated strings; read-only against production) and `scripts/release/xfeed-check.mjs` (v1.8.7: the X feed card — server-rendered, no request to X or any third party, safe links, fixed height, empty state, card order, without JavaScript). In Git Bash prefix `MSYS_NO_PATHCONV=1` when an argument starts with `/`.
- v1.8.1 release checks, all with a real Chrome (`puppeteer-core`) and all read-only against anything that is not localhost:
  - `scripts/release/benchmarks-layout.mjs` — the "Ranking by benchmark" layout at 5 widths × every category: no overlap, no card wider than its list, no gap, no overflow.
  - `scripts/release/ambient-check.mjs` — how far the ambient background moves in a few seconds, frame rate, layouts, long tasks and CLS; Metro flat, reduced motion static.
  - `scripts/release/a11y-check.mjs` — keyboard and focus on the header menu, the home page and the newsletter card; accessible names; contrast per theme.
  - `scripts/release/qa-local.mjs` — **localhost only**: the engine on the 8 purposes × es/en, the share card with hostile parameters, `noindex`, no-JavaScript and blocked-storage degradation, the home → analyzer hand-off.
  - `scripts/release/perf.mjs` — LCP, CLS, long tasks, HTML/JS/CSS bytes, DOM size and page height, desktop and throttled mobile.
  - `scripts/release/capture.mjs --set=before|after` — the before/after screenshots in `docs/release/`; `scripts/release/overflow.mjs` — which elements stick out of the viewport.
- Development-only fixtures (unreachable in production builds), to review pages without credentials: `BENCHMARKS_DEV_FIXTURE=1` (a clearly fictitious benchmark dataset) and `BLOG_DEV_FIXTURE=1` (v1.8.1: six clearly fictitious AI Daily stories, including the two weekly editions; v1.8.3: plus four Tech stories). Example: `BENCHMARKS_DEV_FIXTURE=1 BLOG_DEV_FIXTURE=1 NEXT_PUBLIC_X_HANDLE=promptea_me npm run dev`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `FIREBASE_SERVICE_ACCOUNT_BASE64` | prod only | Firestore telemetry/app feedback **and AI Daily articles** (server-only). Without it, writes fail gracefully and the blog renders empty. |
| `FIREBASE_PROJECT_ID` | prod only | Firestore project id. |
| `BLOG_PUBLISH_SECRET` | required to publish AI Daily (AI and Tech) | Shared secret for HMAC-SHA256 signing of `POST /api/internal/blog/publish`. The AI Daily routine and the AI Daily Tech routine (v1.8.3) use the same value. Use ≥32 random characters. Set it in Vercel **and** in the publishing routine's configuration — the two must match. Never commit it. Reading the blog does not need it; without it, publishing is simply disabled. |
| `GROQ_API_KEY` | optional | Enables the adaptive refiner AND voice transcription. Never exposed to the client. |
| `GROQ_MODEL` | optional | Overrides the refiner model (default `llama-3.3-70b-versatile`). |
| `GROQ_TRANSCRIPTION_MODEL` | optional | Overrides the speech-to-text model (default `whisper-large-v3-turbo`). |
| `ANTHROPIC_API_KEY` | optional | **Secret, server-only.** Enables Claude: the Prompt flow planner (v1.8.9) and the refiner/judge provider (failover target by default). Only an explicit key enables it. Every call goes through the spend cap (see "Claude and the spend cap"). Without it the Prompt flow shows its basic plan. |
| `ANTHROPIC_REFINER_MODEL` | optional | Claude model for refining/judging (default `claude-haiku-5-5`). |
| `AI_MONTHLY_BUDGET_USD` | optional | v1.8.9. Monthly Claude budget in USD (default `100`). Calls stop at budget × `AI_BUDGET_SAFETY_RATIO`. |
| `AI_BUDGET_SAFETY_RATIO` | optional | v1.8.9. Share of the budget where calls stop (default `0.9` → $90). |
| `AI_DAILY_BUDGET_USD` | optional | v1.8.9. Per UTC day (default: the monthly stop ÷ 15, $6). |
| `AI_USER_DAILY_LIMIT` / `AI_REFINE_USER_DAILY_LIMIT` | optional | v1.8.9. Claude requests per visitor (hashed IP) per UTC day: prompt flows (default `12`) and analyzer rewrites (default `40`). |
| `AI_FLOW_STEP_USER_DAILY_LIMIT` | optional | v2.0.0. Regenerate or split one step of a prompt flow: Claude requests per visitor (hashed IP) per UTC day (default `30`), a quota of its own (`flow_step`). |
| `AI_MCP_TOOLS_USER_DAILY_LIMIT` | optional | v2.1.0. "Suggest tools with AI" in the MCP creator: Claude requests per visitor (hashed IP) per UTC day (default `5`), a quota of its own (`mcp_tools`). |
| `AI_MCP_TOOLS_DAILY_LIMIT` | optional | v2.1.0. The same suggestions for **everyone together** per UTC day (default `300`, worst case ≈ US$0.002 each on Haiku). Past it the creator says to try tomorrow, and the day budget the other features share is untouched. |
| `AI_PROMPT_TEST_USER_DAILY_LIMIT` | optional | v2.2.0. "Test both prompts" in the analyzer: Claude calls per visitor (hashed IP) per UTC day (default `10`). A test is two calls (the original prompt and the optimized one), so the default is 5 tests. A quota of its own (`prompt_test`). |
| `AI_PROMPT_TEST_DAILY_LIMIT` | optional | v2.2.0. The same calls for **everyone together** per UTC day (default `400` = 200 tests). The largest test the endpoint accepts reserves ≈ US$0.0034 on Haiku (≤ US$0.67 a day at the cap); a typical one costs ≈ US$0.0005. Past it the analyzer says to try tomorrow. |
| `ANTHROPIC_PROMPT_TEST_MODEL` | optional | v2.2.0. Model that runs both prompts in the test (default `claude-haiku-5-5`). The page tells the visitor which model it is: change the notice (`results.testNotice`) and the method page if you change this. |
| `AI_MCP_MODEL` | optional | v2.1.0. Model for the MCP creator's tool suggestions (default `claude-haiku-5-5`). `AI_MCP_MAX_TOKENS` (default `1800`, at most `4000`) and `AI_MCP_TIMEOUT_MS` (default `20000`, at most `25000`, under the route's 30 s limit) bound each call. |
| `MCP_REVIEW_SECRET` | to moderate MCP entries | v2.1.0. **Secret, server-only**, 16+ characters. Bearer token for `GET/POST /api/internal/mcps/review`. Without it the route answers 503; publishing does not depend on it (v2.1.4). |
| `AI_REPORT_USER_DAILY_LIMIT` / `AI_REPORT_MODEL` | optional | v1.9.1. Executive summaries of the Agent-Ready report: per visitor per UTC day (default `6`) and the model (default `claude-sonnet-5-5`, about USD 0.01 per report). `AI_REPORT_MAX_TOKENS` and `AI_REPORT_TIMEOUT_MS` also exist. |
| `AI_FEATURES_ENABLED` | optional | v1.8.9. `0`/`off` turns every Claude call off without removing the key. |
| `AI_FLOW_MODEL` / `AI_FLOW_MAX_TOKENS` / `AI_FLOW_EFFORT` / `AI_FLOW_TIMEOUT_MS` | optional | v1.8.9. Prompt flow planner: model (default `claude-haiku-5-5`), output cap (`3500`, clamped 1000–8000), effort (`low`), timeout (`25000` ms). |
| `AGENT_AUDIT_STORE` | optional | v1.9.0. `memory` keeps Agent-Ready sessions in memory instead of Firestore. Local development only (refused in production); without Firestore credentials outside production it is already the default. |
| `REFINER_PROVIDERS` | optional | Comma-separated provider order, e.g. `anthropic,groq` (default `groq,anthropic`). Providers without a key are skipped; with no key at all the analyzer stays 100% deterministic (`fallbackReason: "disabled"`). |
| `REFINER_TIMEOUT_MS` | optional | Per-call timeout for a refiner provider (default `10000`). |
| `REFINER_TOTAL_TIMEOUT_MS` | optional | Total budget for the refiner chain incl. failover and repair (default `15000`). |
| `PROMPT_JUDGE_ENABLED` | optional | `1` enables the LLM second opinion (`meta.judge`) on low-confidence analyses. Needs a refiner provider key. Advisory only: `score` is never changed; `meta.judge.blendedScore` = score ± at most 10. Default off. |
| `PROMPT_JUDGE_CONFIDENCE_MAX` | optional | The judge runs only when `meta.confidence` is below this value (default `60`). |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical URLs for SEO. |
| `NEXT_PUBLIC_ENABLE_ADS`, `NEXT_PUBLIC_GOOGLE_ADS_*` | optional | Ad slots + conversion tracking. |
| `NEXT_PUBLIC_X_HANDLE` | optional | Promptea's X account (`promptea` or `@promptea`). Names the account on the X feed card and builds the footer link `https://x.com/<handle>`. If unset it is derived from `NEXT_PUBLIC_X_URL`. |
| `BUFFER_API_KEY` | optional (for the X feed) | v1.8.7. **Secret, server-only.** A Buffer API key (publish.buffer.com/settings/api, any plan, the free one included). The X feed card lists the posts Promptea sent through Buffer. Without it the card shows its "Follow us on X" call to action (or uses `X_FEED_POST_URLS`). Never commit it. |
| `BUFFER_ORGANIZATION_ID` | optional | v1.8.7. The Buffer organization to read (24 hex characters). Default: the account's first organization, looked up once a week. |
| `BUFFER_X_CHANNEL_ID` | optional | v1.8.7. Restricts the feed to one Buffer channel (24 hex). Default: every sent post whose service is X. |
| `X_FEED_POST_URLS` | optional | v1.8.7. Fallback source with no key: up to 10 URLs of Promptea's own posts (comma-separated), read through X's public oEmbed JSON. Used when `BUFFER_API_KEY` is unset, or when Buffer fails and there are no last good posts. |
| `NEXT_PUBLIC_X_URL` | optional | Profile URL for the footer link (default `https://x.com`). Also the fallback source of the handle. |
| `TELEMETRY_TTL_DAYS` | optional | Sets `expiresAt` on anonymous telemetry documents (analysis, match and app events) to now + N days (default `90`). Firestore deletes them only where a TTL policy on `expiresAt` is configured. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | optional | Public Firebase project id, sent with the anonymous once-a-day session event (`/api/telemetry/session`) to tell environments apart. Not needed for the site to work. |
| `DEBUG_ANALYZE` | optional | Extra server logs for /api/analyze (operational metadata only — never prompt content). |
| `NEWSLETTER_DELIVERY_ENABLED` | optional | Set to `true` to allow LIVE Promptea Weekly sends. Default `false` (live runs return `DELIVERY_DISABLED`). `promptea.me` is verified in Resend. |
| `NEWSLETTER_SEND_SECRET` | for the weekly run | HMAC key shared with the weekly routine (≥32 random chars). Without it `POST /api/internal/newsletter/run` returns 503. Never commit it. |
| `NEWSLETTER_TEST_RECIPIENTS` | for test/live sends | Comma-separated addresses (max 5) that receive `test` sends and the canary copy of every live send. Live delivery refuses to start without at least one. |
| `RESEND_API_KEY` | for newsletter delivery | Resend API key. Needed for `test` and `live` runs. |
| `NEWSLETTER_FROM_ADDRESS` | optional | Sender address for the newsletter (default `Promptea Weekly <weekly@promptea.me>`). |
| `NEWSLETTER_EXCLUDED_RECIPIENTS` | optional | v1.8.8. Addresses or `@domain`s that never receive Promptea Weekly (comma-separated). Reserved TLDs (`.test`, `.example`, `.invalid`, `.localhost`) and Promptea's QA mailboxes (`test-qa-*@promptea.me`) are always excluded; the run reports them as `counts.excluded` and the subscribe form refuses them. |
| `CRON_SECRET` | for the routine alert | v1.8.8. **Secret.** Vercel Cron sends it as `Authorization: Bearer …` to `/api/internal/routines/alert` (daily, 16:00 UTC, `vercel.json`). Without it the alert route returns 503 and nothing is mailed. ≥16 random characters. |
| `ROUTINE_ALERT_TO` | for the routine alert | v1.8.8. Up to 3 comma-separated addresses that receive the "a routine is late" email, which also covers missing tweets since v2.1.6 (once a day while the problem lasts). Unset = the check runs but mails nobody. |
| `ROUTINE_ALERT_FROM` | optional | v1.8.8. Sender of that email (default `Promptea Ops <ops@promptea.me>`, on the Resend-verified domain). |
| `ROUTINE_HEALTH_SECRET` | optional | v1.8.8. **Secret.** A second bearer token for the read-only `GET /api/internal/routines/health` (so a human can look without the cron secret). `CRON_SECRET` also works there. |
| `OPENROUTER_API_KEY` | for live benchmarks | Server-only key for `GET https://openrouter.ai/api/v1/benchmarks` (any valid OpenRouter key; 30 req/min, 500 req/day). Without it `/benchmarks` serves the last valid snapshot (Firestore `benchmark_snapshots/latest`) or an honest empty state. |

AI Daily reuses the existing `FIREBASE_SERVICE_ACCOUNT_BASE64` and `FIREBASE_PROJECT_ID`, and `NEXT_PUBLIC_SITE_URL` for canonical, `hreflang`, sitemap, and feed URLs. `BLOG_PUBLISH_SECRET` is the only required variable for AI Daily publishing. Newsletter subscriptions are stored in Firestore using the same Firebase configuration.

## Architecture map

- `lib/domain.ts` — single source of truth for languages, targets, purposes, task types, formats, refinement strategies, and fallback reasons. Zod schemas (`lib/validators.ts`) and UI options derive from it; drift is test-enforced.
- `lib/engine/` — deterministic analyzer (lint, features, scoring, builder, classifier).
- `lib/refine/` — adaptive pipeline (router, literals, language, budget, quality gate, Groq orchestrator, schema).
- `lib/models.ts` — verified model registry (see policy below).
- `lib/engine/modelProfiles.ts` — per-model prompting profiles (deterministic shaping switches + adaptive-refiner rules), each citing its first-party guide.
- `lib/engine/imagePrompt.ts` — deterministic image-prompt composer and the image quality checks shared with the adaptive gate.
- `lib/newsletter/` — Promptea Weekly: `dates.ts` (covered week), `compose.ts` (edition from AI Daily), `render.ts` (HTML/text email), `config.ts` (delivery gates), `run.ts` (dry_run/publish/test/live orchestration), `archive.ts` + `paths.ts` (public archive rules and URLs), `email.ts` (Resend mailer), `server.ts` (Firestore store, ledger, subscribers); `app/api/internal/newsletter/run/` is the signed endpoint.
- `lib/blog/` — AI Daily module: `types.ts` (Zod schemas for posts, blocks, sources, publish payload), `dates.ts` (editorial timezone, freshness guard, idempotency key and document id), `render.ts` (inline markup parsing, plain-text, word count, reading time, XML escaping), `filters.ts` (pure search/filter/sort/paginate over article cards, plus facet collection), `server.ts` (server-only Firestore access: list, fetch by slug, publish, correct, run log).
- `app/[lang]/blog/` — AI Daily index and article pages (server-rendered, ISR-cached, degrade to empty when Firestore is unavailable); `app/api/internal/blog/publish/` — the HMAC-signed publish endpoint.
- `lib/benchmarks/` — v1.7.0 benchmarks: `schema.ts` (per-row Zod validation of the OpenRouter contract), `catalog.ts` (what each benchmark measures, metric, limitations), `normalize.ts` (one ranking per benchmark, prices per 1M tokens, frontier definition), `load.ts` (fetch → validate → live / last snapshot / unavailable), `server.ts` (key + Firestore snapshot); `app/api/benchmarks/` is a public status endpoint.
- `lib/blog/sources.ts` — v1.8.3: the curated source registry (tiers, feed URLs, usage rules); `lib/blog/feed.ts` + `feedRoute.ts` — the RSS feed of each section; `components/blog/BlogIndexView.tsx` — the index shared by `/blog` and `/blog/tech`; `lib/seo/content/sourcesPage.ts` — the `/sources` document.
- `lib/rateLimit.ts` — v1.8.3: per-instance fixed-window limiter used by `/api/analyze` (30/min per client), `/api/analyze-llm` (6/min) and `/api/transcribe` (8/min, 60/day). The endpoints that reach a paid provider also require a same-origin, non-bot request.
- `lib/mcps/` — v2.1.0 MCP Hub: the directory (seed, cached listing, filters, install snippets, submission store) and `creator/` (spec, project generator, browser zip, AI suggestions). `packages/promptea-mcp/` — the local MCP package, bundled from `lib/engine`, `lib/prompts/packs` and `lib/agentReady`.
- `lib/blog/marquee.ts` — homepage news marquee eligibility (published in the last 72 h by `publishedAt`, never rejuvenated by edits).
- `scripts/showcase/` — records and encodes the product tour video for `/how-it-works` from the real app (see its README). The v1.7.0 recording was removed in v2.0.0; `lib/showcase.ts` keeps the tour hidden until a new one is rendered.
- `components/analyzer/`, `components/results/` — decomposed feature modules; `PromptBox`/`ResultsPanel` orchestrate.
- `app/globals.css` + `lib/themes.ts` — theme tokens (Pure Glass; partials in `app/styles/`) and registry.
- `app/[lang]/dictionaries/` — EN/ES/PT/ZH copy (key parity is test-enforced). Terminology: `docs/i18n/pt-glossary.md`, `docs/i18n/zh-glossary.md`.
- `next.config.ts` — redirects, the markdown-twin rewrites and (v1.8.3) the baseline security headers. No environment variable was added in v1.8.3.

## Theme architecture

**v2.0.0: one theme, Pure Glass.** `pureglass` is forced (next-themes `forcedTheme`) and rendered server-side on `<html class="pureglass" data-theme="pureglass">`; any stored value migrates to it. Its tokens are in `app/styles/tokens.css`. Aqua, Metro and Glass are retired, not deleted: their CSS sits in `app/styles/legacy/` and `lib/themes.ts` still registers them (`RETIRED_THEMES`), so bringing one back is a change to `ACTIVE_THEME` and `Providers.tsx`. The rest of this section describes how the themes worked until v1.9.3.

Semantic CSS custom properties per theme (`--canvas`, `--surface`, `--line`, `--ink`, `--accent`, state colors) mapped into Tailwind utilities (`bg-canvas`, `text-ink-muted`, `border-line`…). Components never reference theme names or raw palette values — adding a theme is one token block in `globals.css` plus one entry in `lib/themes.ts`. `next-themes` stamps both a class and `data-theme` on `<html>`; System maps to Aqua (light) / Metro (dark). Glass (v1.7.0) follows the system light/dark preference with its own material (translucent fill, luminous edges, blur) and falls back to opaque surfaces without `backdrop-filter` or with `prefers-reduced-transparency`; an optional SVG refraction runs only in Chromium (`components/GlassEnhancer.tsx`). A stored preference for the retired "Old version" (`classic`) migrates to System before first paint. The choice persists.

## Model registry maintenance policy

1. Verify model ids **only** against official provider documentation (each entry stores `sourceUrl` + `verifiedAt`).
2. Never add a model from a blog post, social post, or memory.
3. When a model is superseded: set `status` (`legacy`/`deprecated`) + `replacementId` — don't delete (old links/telemetry keep resolving).
4. Exactly one `defaultForTarget` per target; only `stable`/`preview` entries are selectable. All of this is enforced by `lib/__tests__/models.registry.test.ts`.
5. Every selectable entry names a `promptProfile`; a new profile is added only when a provider documents a real prompting difference (`lib/__tests__/model.profiles.test.ts` keeps the guidance from drifting).

Promptea optimizes prompts *for* these models; it does not execute them.

## Privacy & telemetry

Raw prompt text and attachment content never leave the analysis request: telemetry stores only operational metadata (score, task type, finding ids, counts) through a whitelist sanitizer (`lib/telemetry/sanitize.ts`, test-enforced). Server logs contain no prompt content. The optional refiner receives prompt text transiently to produce the rewrite and nothing is persisted there.
