# Changelog

All notable changes to Promptea are documented here.

---

## v2.2.0 — 2026-12-30

**The analyzer talks about your prompt, and the MCP Lab can start from a page.**

### Added
- **Analyzer, review.** The AI step returns up to five notes about the prompt itself. Each one quotes a fragment, says what it costs and what the optimized version changed. A quote the prompt does not contain is dropped.
- **Analyzer, questions you can answer.** What is missing is asked as up to three questions. `/api/analyze` takes the answers and rewrites the prompt with them as facts; without an LLM they are appended to the deterministic prompt.
- **Analyzer, test both prompts.** `POST /api/analyze/test` runs the original prompt and the optimized one once each on Claude Haiku 5.5, only when the visitor asks, and stores nothing. New budget feature `prompt_test`: 10 calls a visitor a day and 400 a day for everyone, inside the existing monthly and daily spend caps.
- **MCP Lab, "Start from a page".** Paste a site's address and the Lab proposes tools that already work, not stubs: `read_page`, `list_pages` and `search_pages` (sitemap), `latest_posts` (RSS, Atom or JSON Feed), `get_site_guide` (llms.txt) and up to six public GET operations of an OpenAPI description in JSON. They sit on the canvas next to hand-made blocks.
- `POST /api/mcps/from-url` does the analysis on Promptea's server: robots.txt first, at most 16 requests and 30 seconds, identified as `PrompteaMcpLab`. Same-origin browser requests only, 4 a minute a visitor and 40 a minute in all. No AI, nothing stored.
- The downloaded server carries the code that reads the site (`src/site.ts`, `src/parse.ts`, `src/ip.ts`). It reads one site only, refuses internal addresses (by literal, by name and by redirect), follows at most four redirects and never out of the site, caps an answer at 1.5 MB and 10 seconds, obeys robots.txt and reports a login or a block instead of working around it.

### Changed
- The score is still deterministic. The score card says what it measures.
- The method page, the FAQ, the landings and the privacy policy say what now travels: the answers and the two prompts of a test, and the address pasted in the MCP Lab.
- `safeFetch` accepts manual redirects and a caller's own User-Agent.
- `npm run gen:mcp-runtime` copies the runtime into the generator; a test fails when the copy is stale.

### Not included
- Pages drawn with JavaScript are detected and reported, not rendered. Pages behind a login, blocked pages and pages robots.txt disallows get no server. OpenAPI in YAML and operations that need a key are left out and counted. `search_pages` looks at page addresses, not at their text.

---

## v2.1.8 — 2026-12-28

**On Mondays, the AI Daily morning edition covers all of Sunday.** Sunday's evening edition is the week-ahead and the Monday window opened at 20:00, so Sunday's news had no edition. On 2026-12-27 it left out Google DeepMind's cryptanalysis safeguards for Gemini, published at 11:50.

### Changed
- `daily-morning` accepts, on a Monday, an event of the Sunday before at any hour. `eventAt` is optional there: a source that gives only the date is enough. The page shows the real date of the event, and the story is stored under Monday (`payloadKeyDay`).
- Tuesday to Friday nothing changes: from 20:00 of the day before, and only with the time of the event. Saturday stays out on Mondays.
- The text of the morning routine explains the Monday window. It has to be pasted into the routine after this version is deployed.

---

## v2.1.7 — 2026-12-27

**One copy of the community MCP list, and an alert that does not call an empty morning a failure.**

### Fixed
- The list of community MCPs was cached twice, once for the `/mcps` pages and once for `sitemap.xml`: two Firestore queries an hour instead of one. With today's 11 entries that is at most 528 → 264 reads a day. It now goes through `lib/cache/stable.ts`. The AI Daily lists, the RSS feeds and the MCP detail were checked too: each is read from a single bundle and none is nested, so they stay as they were.

### Changed
- The routine alert no longer says that AI Daily (morning) is "late". That slot is optional: the email says how many runs in a row had no story, and that it cannot tell an empty run from a failed one.
- For that slot alone, the email goes out only on days with a new run without a story. From 25 to 27 December it sent the same email three times, two of them on a weekend, when the routine does not run. The other routines still alert every day.

---

## v2.1.6 — 2026-12-27

**Fewer requests to Buffer, and a warning when there are no tweets scheduled.** On Sunday 2026-12-20 the weekly tweets routine got a 429: the account's 1,000 requests every 30 days, shared by the site's key and the MCP connections, had run out. Nothing was scheduled and nobody was told.

### Fixed
- `/api/x-feed` and the AI Daily pages kept two separate caches of the same feed, so the site called Buffer up to 24 times a day instead of 12. Next.js builds the key of `unstable_cache` from the compiled text of the function, and the bundler compiles it once for pages and once for routes. `lib/cache/stable.ts` gives both copies the same key.
- Without `BUFFER_ORGANIZATION_ID`, the organization was looked up with every refresh and not once a week: a cached function called inside another one never reads its cache.

### Changed
- The feed is refreshed every 6 hours (it was 2), in fixed windows: 4 requests a day.
- When Buffer fails, a 429 included, the card keeps the last good posts for up to 7 days, and Buffer is not asked again until the next window. They come from the same cache; nothing new in Firestore.

### Added
- The daily routine alert also checks, Monday to Saturday, that X has a post scheduled in Buffer for the next 48 hours. One read-only request a day. If Buffer cannot be read, the email says so and never reports it as "no tweets".

---

## v2.1.5 — 2026-12-23

**The AI Daily morning edition also covers the evening before.** It ran at 9:00 and took only events of that same day, so anything published after the 20:00 edition fell between the two.

### Changed
- `daily-morning` accepts an event from 20:00 (Buenos Aires) of the previous day. The payload has to carry the time of the event in the new `eventAt` field; without it, yesterday's event is still `stale_event`.
- Such a story keeps its real `eventDate`, shown next to the publication date, and is stored under the morning it runs, so it cannot collide with the previous day's edition.
- The weekly newsletter groups morning stories by the day they ran.
- The morning routine's instructions (`docs/editorial/routines/promptea-ai-daily-morning.txt`). They have to be pasted into the routine **after** this version is deployed.

The evening, Tech and weekly editions do not change.

---

## v2.1.4 — 2026-12-22

**A community section in the MCP directory, with automatic checks instead of a manual queue.** The report is [`docs/release/v2.1.4/release-report.md`](./docs/release/v2.1.4/release-report.md).

### Added
- "Built by the community" on `/mcps`, with the newest entries, and a source filter (`?source=verified|community`).
- Automatic checks (`lib/mcps/checks.ts`). A submission that passes is published at once; one that fails is not stored, and the form lists what to fix in the four languages.
- `GET /api/internal/mcps/recheck`, a daily cron: repeats the checks, lists what was pending and takes off what stopped passing.
- "Report a problem" on community pages (a GitHub issue).

### Changed
- The author shown is the repository's owner on GitHub; the form no longer asks for it.
- A folder's link always points to the default branch.
- `/api/internal/mcps/review` is now for taking entries down or verifying them by hand.
- Submit limits: 3 per minute and 8 per 10 minutes, so an author can fix and resend. Still 3 published per person and 40 in all per day.

---

## v2.1.3 — 2026-12-22

**More MCP servers tested, in two clients, and two fixes.** The report is [`docs/release/v2.1.3/release-report.md`](./docs/release/v2.1.3/release-report.md). Nothing new in Firestore.

### MCP directory
- "Tested by Promptea" covers 13 of the 20 servers, in Claude Code and Codex CLI (it was 9, in Claude Code). New: Git, Fetch, Time and MarkItDown. The record is [`docs/release/v2.1.3/mcp-tests.md`](./docs/release/v2.1.3/mcp-tests.md).
- Each server page says in which clients it was tested and when. The hint explains what the badge means, and that it is not a security audit.
- `scripts/release/mcp-clients.mjs` connects the servers in real clients with the config the directory shows, in clean folders and without passing on this machine's environment.
- Git lists `git_diff_summary`. Chrome DevTools has 38 tools on by default.

### Fixed
- Voice dictation: cancelling while the browser was asking for permission still opened the microphone and started a recording.
- MCP Lab between 760 and 1099 px: the sticky blocks column slid over the preview and took its clicks.

---

## v2.1.2 — 2026-12-22

**API prices for every model, a December model pass, more Resources and a polish of the MCP Hub.** The report is [`docs/release/v2.1.2/release-report.md`](./docs/release/v2.1.2/release-report.md). No payments and nothing new in Firestore.

### API pricing (`/[lang]/models/pricing`)
- One table with input, cached input and output per million tokens for every current model, the cost of 1,000 requests, long-prompt and peak-hour rates, and announced changes. Every price links to the provider's own page. In four languages, with a `.md` twin, sitemap entry and structured data.
- `lib/modelPrices.ts` holds the prices. A dated change replaces the old rate on its day: Gemini 3.8 and 3.6 Flash double on 2027-01-01. A unit test fails if a current model has no price. The app's own spending guard (`lib/ai/pricing.ts`) is separate and did not change.
- Model cards and their markdown twins show the price.

### Models (2026-12-22 pass)
- **Added:** Claude Opus 5.6, Claude Sonnet 5.6, Gemini Helium, GPT-6.1 Terra and Doubao Seed 2.2 Turbo.
- **Defaults:** Claude moves to Opus 5.6 and Gemini to Gemini Helium.
- **Superseded:** Claude Opus 5.5 and Sonnet 5.5 are legacy and resolve to 5.6. The older Claude entries point to 5.6 too.
- **Corrected:** native search on seven models, structured output on GLM-5.3-Flash, PDF input on Grok 4.3, and Perplexity's levels, which its docs now call effort levels. Pages read: [`docs/release/v2.1.2/models-verification.md`](./docs/release/v2.1.2/models-verification.md).

### Resources and SEO
- Guides `reduce-ai-api-costs`, `ai-prompts-for-resumes` and `ai-prompts-for-social-media`. Glossary terms `prompt-caching`, `reasoning-effort`, `ai-agent`, `tool-calling`, `embeddings` and `fine-tuning`. All in four languages.
- `ItemList` structured data on the guides, glossary, models and MCP hubs; clearer titles on guides, models and MCPs; links between models, prices, guides and terms.
- `llms-full.txt` lists the guides by job as an outline, which takes the Spanish file from 333 KB to about 304 KB before AI Daily.

### MCP Hub
- Each server page has structured data (`SoftwareSourceCode` and breadcrumb), a title with what it offers, similar servers and links to the guide and the glossary.
- The category filter only offers categories that have servers, and the transport filter says "Todos" in Spanish.
- **Fixed:** on a phone, the MCP Lab with blocks on the canvas widened the page from 375 to 514 px. The dropdowns of the Hub show their arrow again. On phones the filters take two columns.
- `mcp-e2e.mjs` measured overflow against a width that grows with the page, so it missed the Lab bug; it now uses the document's own width. `a11y-check.mjs` knows the current menu.

### Fewer Firestore reads
On 2026-12-14 and 12-15 the site read 86,583 and 50,254 documents, over the 50,000 free per day.

- The listing behind `sitemap.xml`, `llms.txt` and the markdown index goes through the shared data cache, without the long texts, instead of a copy per function instance that every cold start and every deploy read again. `llms-full.txt` reads only the 20 newest stories whole.
- The AI Daily lists and feeds keep their cache for a day instead of an hour. Publishing a story still refreshes them at once.

## v2.1.1 — 2026-12-15

**MCP Lab, a deeper MCP directory, an easier home, MCP in Resources and a model lifecycle pass.** One PR in seven parts; the report is [`docs/release/v2.1.1/release-report.md`](./docs/release/v2.1.1/release-report.md) and the costs are in [`docs/release/v2.1.1/costs.md`](./docs/release/v2.1.1/costs.md). Nothing new reads or writes Firestore.

### MCP Lab (`/[lang]/mcps/new`)
- The three-step creator becomes a canvas: a palette of blocks (`lib/mcps/creator/blocks.ts`), drag and drop with dnd-kit (pointer, touch and keyboard), one card per tool with inline editing, and a side panel with the generated code, the install config and a sample run.
- A guide of four steps tracks what is left; the draft is checked live and the zip is still built in the browser. "Suggest blocks with AI" keeps its v2.1.0 caps.
- `McpCreator.tsx` is removed. 23 new tests (`mcps.lab.test.ts`); the e2e script drives the Lab.

### MCP directory
- "What is an MCP?": a native `<dialog>` with a four-step animated walkthrough, pause and step controls, reduced-motion aware, and a slot for a video (`MCP_EXPLAINER_VIDEO`, empty).
- Two more clients, Gemini CLI and ChatGPT (remote servers only). Clients that cannot run a transport are no longer offered for it.
- Compatibility per client in three levels (config available, documented by the author, tested by Promptea). With a client selected, results are ordered by level. Nine servers are marked as tested in Claude Code, each with a dated record in [`docs/release/v2.1.1/mcp-tests.md`](./docs/release/v2.1.1/mcp-tests.md): Promptea, Filesystem, Memory, Playwright, Context7, Chrome DevTools, Sequential Thinking, Microsoft Learn and Exa. A unit test fails if an entry says "tested" without a row there. The tests also corrected two tool counts (Filesystem 14, Chrome DevTools 37 by default).
- 12 more seed servers (20): Git, Sequential Thinking, Time, Microsoft Learn, Exa, Firecrawl, Brave Search, MongoDB, Neon, Desktop Commander, Tavily and MarkItDown, each checked at its repository on 2026-12-15.
- `mcp.promptea.me` as a share link (domain and `NEXT_PUBLIC_MCP_SHARE_URL` set in Vercel on 2026-12-15) and a "Share this section" button.

### Home and tagline
- "Want an easy start?": the prompt box is a larger card with a lead line and voice dictation (the existing `/api/transcribe`, with its limits).
- Tagline "Your daily hub of AI tools" across the site. The home `<title>` is unchanged.

### Resources and SEO
- Guide `mcp-servers-explained` and glossary terms `mcp`, `mcp-server`, `mcp-client`, `mcp-tools` and `mcp-transport`, in four languages, with sitemap, hreflang, `.md` twins and llms entries.
- `llms-full.txt`: glossary terms link their example prompt and list their FAQ questions, to stay inside the size budget. Model pages also list only their FAQ questions there.

### Models (2026-12-15 pass)
- **Six new models**, each read on the provider's own page, with capabilities, prompting profile and notes in four languages: GPT-6.3 Astra, GPT-6.2 Sol, Gemini 4 Neon, Qwen4 Max, GLM-5.4 and MiniMax-M4.
- **Defaults:** GPT moves to GPT-6.3 Astra, Qwen to Qwen4 Max, GLM to GLM-5.4 and MiniMax to MiniMax-M4. Gemini stays on 3.8 Flash. The previous GPT, Qwen and GLM defaults stay selectable.
- **Retired or superseded:** MiniMax-M3 legacy (to M4), MiniMax-M2.7 deprecated (to M4), Grok Build 0.1 deprecated (to Grok 4.7), Gemini 4 Argon deprecated (to Gemini 4 Carbon), Gemini 3.7 Flash legacy (to 3.8 Flash), Kimi K2.6 and K2.7 Code deprecated (to K3.1 Pro), GPT-4.1, GPT-4o and GPT-4o mini deprecated (shutdown 2027-01-14, to GPT-6 Luna). Qwen3-Max now points to Qwen4 Max.
- Every entry with a real model id is verified on 2026-12-15; seven generic or very old entries (Claude Sonnet/Opus/Haiku, Gemini Pro/Flash, Grok 2, Llama 3 70B) keep their earlier date. 38 models are selectable, the same number as before. Pages read and what each one says: [`docs/release/v2.1.1/models-verification.md`](./docs/release/v2.1.1/models-verification.md).

### Blog → X through Buffer (off)
- `lib/social/announce.ts`: after a new story is stored, the publish route can queue one English post (title, tagged link, up to two hashtags) on the X channel. It runs only with `BLOG_X_AUTOPOST=on`, `BUFFER_API_KEY` and `BUFFER_X_CHANNEL_ID`. No new secret. Never run against the live API.

---

## v2.1.0 — 2026-12-14

**MCP Hub: a directory of MCP servers, a creator that writes your own, a local Promptea MCP package, and the hosted Agent-Ready MCP no longer hangs.** One PR in six parts; the report is [`docs/release/v2.1.0/release-report.md`](./docs/release/v2.1.0/release-report.md) and the costs are in [`docs/release/v2.1.0/costs.md`](./docs/release/v2.1.0/costs.md). Nothing is published to npm.

### The hosted MCP no longer hangs
- **Cause:** when Firestore accepted the connection and never answered, no call had a deadline. A `tools/call` waited forever locally and got a 504 at 60 s on Vercel, after the SSE stream had already opened with a 200, so the agent never got an answer.
- `lib/async/deadline.ts` (`withDeadline`, `streamWithDeadline`). The Firestore store gives every read, write and transaction 8 s, and `reserveScan`'s queue no longer sticks behind a hung transaction.
- `runTool()` has a deadline per tool (20 s; `recheck` 50 s, a scan 40 s) and a typed error for the agent. A write that times out says it may have been saved. The raw error never leaks.
- `/api/mcp/[session]` has a 55 s backstop on the response and its stream, and answers a JSON-RPC error for every open id.
- `agentReady.mcp.hang.spec.ts` reproduces the hang with the real firebase-admin against a socket that never answers.

### `promptea-mcp`, a local MCP package (not published)
- `packages/promptea-mcp`: a stdio MCP server with `analyze_prompt`, `list_templates` / `get_template` (the 36 templates of the prompt packs) and the Agent-Ready audit (`audit_site`, `get_audit`, `list_fixes`, `get_fix`, `mark_fix_done`, `recheck`), audits kept in memory.
- It reuses the site's modules (`lib/engine`, `lib/prompts/packs`, `lib/agentReady`) bundled with esbuild: no copy of the logic. The pack templates moved out of the 6 pack pages into `lib/prompts/packs/`, byte for byte, with stable ids; the 24 prerendered pages are unchanged.
- The build fails if code from `node_modules` gets in or the bundle reads environment variables. MIT licence for the package only; README in English for Claude Code, Claude Desktop, Cursor and Codex. Ready for npm, not published.

### MCP directory
- **`/[lang]/mcps`:** search and filters by category, transport and client, 12 per page, with the state in the URL. An ISR page revalidated every hour. With no match it says so and offers to clear the filters or submit one; if the store cannot be read, it still lists the seeds. 8 seed servers, checkable at their source: Promptea, Filesystem, Fetch, Memory, Playwright, GitHub, Context7 and Chrome DevTools.
- **`/[lang]/mcps/[slug]`:** the install config for Claude Code, Claude Desktop, Cursor, VS Code, Codex and Windsurf, with a copy button. Only placeholders, never values. Community entries say they are not verified until they are.
- **`/[lang]/mcps/submit`** (noindex): paste a public GitHub URL and the browser reads its README, package.json and LICENSE to fill the form. The server never downloads or runs anything from the repository.
- **`POST /api/mcps/submit`:** zod validation of the URL and payload, a bot filter, a honeypot, per-minute and 10-minute limits, and daily caps per client and overall in a Firestore transaction. Everything lands as pending.
- **Manual review:** `GET/POST /api/internal/mcps/review` with `MCP_REVIEW_SECRET`. Nothing is listed until a person approves it; without the secret the route is closed.

### MCP creator
- **`/[lang]/mcps/new`** builds an MCP server in three steps: describe it, define its tools, download it. The project is TypeScript on the official SDK (`@modelcontextprotocol/server` v2) with zod over stdio, a README with the config for each client and a CLAUDE.md with the rules for finishing it, plus a prompt to finish it in Claude Code in 4 languages.
- **The zip is built in the browser** by a dependency-free writer: nothing is uploaded. Free text reaches the generated code only through `JSON.stringify`.
- **Optional "Suggest tools with AI"** (`POST /api/mcps/suggest`): Claude Haiku within the existing spend cap, a quota of its own (`mcp_tools`, 5 per visitor per day), a global cap of 300 per day (`AI_MCP_TOOLS_DAILY_LIMIT`), 4 per minute, same origin, no AI for bots. Without AI, you write the tools yourself.
- A test builds the generated project for real and talks to it over stdio.

### Costs and usage
- Public pages open no realtime listeners and load no Firestore SDK in the browser. The listing and the detail are ISR, 1 hour, through the data cache; the creator and the form read nothing on the server; queries are bounded. `lib/__tests__/mcps.costs.test.ts` pins these rules.
- Per visit, the directory, the detail and the creator cost 0 Firestore reads and 0 AI calls. A submission costs 2 reads and 2 writes; one AI suggestion, 3 reads, 5 writes and one Haiku call (≈ US$0.0005, worst case US$0.0017). The full table and the worst case per day are in `costs.md`.

### Site, SEO and GEO
- **MCPs is a function** in `lib/functions.ts` (a plug icon, the "New" badge, moved from Flow): it shows up in the home hub, the sidebar, the footer, How It Works, About, `llms.txt` and the JSON-LD.
- **How It Works** gains an MCPs part (when to use it, what you get, four steps) and its FAQ counts five AI uses.
- **Sitemap and `llms.txt`:** the directory, the creator and each seed server in the 4 languages, with titles and descriptions; `/mcps/submit` stays out. Page descriptions are clamped to 160 characters.
- **Polish from the screenshots:** shell commands no longer break inside a token on phones (`ShellText`); copy buttons say when the clipboard fails; the form moves focus to its confirmation. The form and the creator show what they are doing (reading the repo, sending, suggesting) and say what failed.
- **Checks:** `scripts/release/mcp-e2e.mjs` drives the listing, detail, form (with moderation) and creator in real Chrome against `next start`, without Firestore or AI keys, and takes the EN/ES desktop and mobile screenshots in `docs/release/v2.1.0/shots/`.

---

## v2.0.0 — 2026-12-09

**Promptea grew past "analyze a prompt": a new home, a new navbar, one "Pure Glass" theme and Flow v2.** One PR; the report is [`docs/release/v2.0.0/release-report.md`](./docs/release/v2.0.0/release-report.md). The npm package is still pending.

### Design
- **One theme, "Pure Glass"** (`pureglass`): dark greyscale (base `#0e0e10`, not black) with translucent glass and a near-white accent, forced through next-themes `forcedTheme` and rendered server-side on `<html class="pureglass" data-theme="pureglass">`. Aqua, Metro and Glass are disabled and unreachable, not deleted: their CSS moved verbatim to `app/styles/legacy/` (still imported, never matched), `ThemeToggle`, `GlassEnhancer` and `AnimatedBackground` stay in the repo unreferenced, and stored values migrate to `pureglass`.
- **The stylesheet is split:** `app/globals.css` imports `app/styles/{tokens,base,primitives,chrome,brand,motion,i18n-zh}.css` and one file per section in `app/styles/sections/`. Tests read the whole set through `lib/__tests__/helpers/css.ts`.
- **Motion layer** (`components/motion/`, all of it respects `prefers-reduced-motion`): a low-res animated backdrop, a bubbles canvas that keeps out of text and cards, a custom cursor on fine pointers only, Lenis smooth scroll, scroll reveals through one `data-reveal` attribute driven by GSAP ScrollTrigger (content is visible without JavaScript) and magnetic hover on primary buttons and the home dots. New dependencies: `gsap`, `lenis` and `glisse`.
- **Logo** (`components/brand/`): a thinner lowercase "promptea" wordmark (Space Grotesk 400, drawn as SVG glyphs; see the second pass below) and an animated SVG mascot with moving parts, the only colour in the brand. Its idle loops run only on the home logo; the header and footer logos keep the entrance, hover hop and wave. `BrandMascotHop.tsx` is gone.
- **Every section restyled** on shared primitives: Analyzer, Best AI, Flow, Agent-Ready, AI Daily, Benchmarks, Models, Prompts, Guides, Glossary, Library, How It Works, About, Methodology, Changelog and Share. Tool pages share one `.page-title`; the mode switcher uses short labels on phones.

### Home and navigation
- **The home is the hub:** the logo as the only `<h1>`, with lines that draw in to one bubble per function, read from `lib/functions.ts` (Analyzer as the main dot, Find the best AI, Flow, Agent-Ready, AI Daily, Benchmarks, and Resources fanning out Prompts, Guides, Models, Glossary and Library; all of them real links in the server HTML). Under it: the prompt bar (the Analyzer's quick entry), the news strip and the newsletter. Latest stories, the Benchmarks teaser, the Agent-Ready block and the X feed left the home; their components stay. Hover and focus cards can be hovered and dismissed with Escape; the hub's animations pause when it is off screen. On phones the dots hang from a trunk line.
- **Navbar:** a floating glass pill with Tools ▾ · AI Daily · Benchmarks · Resources ▾ (disclosure buttons, links in the server HTML), the language switcher and a mobile sheet that closes when focus leaves it. No theme toggle. `NAV_LINKS` is derived from `lib/functions.ts`.
- **Footer:** the full sitemap, with a back-to-top button.

### Flow v2
- **Gates:** every step that ends a branch carries a validation gate (2 to 4 criteria and a check prompt), attached to the card instead of being an extra step.
- **Editing:** reorder within a row in the tree, and an edit list that only offers valid positions; add, remove and edit steps (up to 8).
- **Regenerate or split one step** (`POST /api/flow/step`): its own `flow_step` budget, 30 per visitor per day (`AI_FLOW_STEP_USER_DAILY_LIMIT`). While a step is being regenerated or split, every edit that could renumber the steps waits, and an answer drafted for an older numbering is dropped instead of being wired to the wrong steps.
- **6 ready-made examples** (`/flow?example=<id>`: prompt chaining, a code feature, a research decision, a sales proposal, a data analysis and a blog post), linked from the matching guides. No AI and no quota.
- **Library:** a flow is saved only on an explicit click, in the Library's new Flows tab.
- **Exports:** Markdown (one .md or the clipboard), Claude Code, Codex and Orca (experimental) as a .zip or a "copy setup prompt". The Codex export ships its AGENTS.md section as `.promptea/flows/<slug>/AGENTS.section.md`, and the setup prompt appends it to the repo's AGENTS.md, never replacing it. Promptea writes the prompts and the files; it runs no agent.
- **Telemetry:** `Flow Exported`, `Flow Edited`, `Flow Saved` and `Flow Example Opened`.

### Content, SEO and GEO
- **How It Works** rewritten for SEO/GEO with one part per function, its FAQ updated ("Is Promptea free?" lists every AI use and what happens at each limit), and a link to the methodology. The product tour video is hidden until it is re-recorded in the new UI.
- **One list of functions** (`lib/functions.ts`) feeds the hub, the navbar, the footer, How It Works, the About page, `llms.txt` / `llms-full.txt` and the JSON-LD `featureList`, so Flow and Agent-Ready are no longer missing from any of them.
- **Methodology** gains "How the Agent-Ready score is calculated" (checks, categories, core/emerging points and the 14-day session, read from the code) and lists the Agent-Ready report summary among the LLM uses.
- **Paths stay paths:** every function remains `/{lang}/{function}` on the one origin; no subdomains.

### Second pass before release (2026-12-06)
After the owner's review of the preview. Still v2.0.0, unpublished.
- **Wordmark, one step bolder:** Space Grotesk Regular 400 instead of Light 300 (`scripts/brand/build-wordmark-glyphs.mjs --weight=300|400|500`, glyphs regenerated). The box barely moves (4578×863), so `GAP` and `MASCOT_H` stay.
- **Mascot:**
  - Fixed: it disappeared for about half a second after a hover. When the hop ended, the entrance animation matched again and replayed from opacity 0. `LogoMotion` now marks the entrance as done.
  - Redesigned for a grey site: greyscale at rest, mint on hover, keyboard focus and for 2.6 s after a tap. On the home logo it keeps a calm loop (bob, blink, a wave every 8 s, the sparkles); with `prefers-reduced-motion` nothing moves.
  - Cheaper to draw: the mascot is now a stack of HTML-level layers (one SVG per moving part) animated only with transform and opacity, instead of animated nodes inside one SVG. Idle layouts on the home went from about 75 per second to 0.2.
- **Background bubbles keep out of the hub:** the hub is a "calm" keep-out zone (`data-bubbles-calm`): bubbles fade out completely before entering it and do not react to the pointer while it is over the hub.
- **Resources fan:** opens on hover and stays open while the pointer travels to a pill (an invisible bridge plus a 380 ms grace period), a click pins it, Tab and Escape work, and every pill's card shows in one shared slot under the fan instead of covering the next pills. The pills lost their magnetic pull (it dragged them from under the pointer). On phones the tree's links are 44 px tall.
- **News strip:** moved from under the prompt bar to the header's row on the home page: navbar on the left, "Latest AI news" on the right (label renamed in the four languages). On phones it sits to the left of the menu button with a dot instead of the label. Other pages keep the centred navbar and have no strip; with no headlines in the last 72 hours the navbar stays centred.
- **Scrollbars:** thin translucent thumbs that match Pure Glass on the page and on every inner scroller, through `::-webkit-scrollbar` where it exists and `scrollbar-color` / `scrollbar-width` elsewhere (Firefox). The standard properties are only set where the WebKit pseudo-elements are not supported, because in Chromium they switch those off.
- **Footer:** the giant "promptea" is gone (`components/footer/FooterWordmark.tsx` deleted, with its CSS).
- **Page for AI agents** (`/{lang}/agents`, `lib/seo/content/agentsPage.ts`): what Promptea is, how to read it as markdown, what a program can call (`GET /api/benchmarks` and its OpenAPI, the MCP server of an Agent-Ready audit, the WebMCP tool `analyze_prompt`, the `.well-known` documents), what is for people only, and how to cite. Four languages.
  - People reach it from a pill under the prompt bar ("Are you an agent? Come in here") and from the footer.
  - Programs reach it from `llms.txt` (a line at the top plus its markdown twin in the list), the `softwareHelp` of the SoftwareApplication JSON-LD, a `Link: </{lang}/agents>; rel="service-doc"` header on every page, the sitemap, its twin `/{lang}/agents.md` and `Accept: text/markdown`.
  - It is not copied into `llms-full.txt`: that file has a size budget and the page describes the site, it is not content.
- **Sidebar prototype** (`components/nav-preview/`), to compare with the navbar: an icon rail that expands on hover, focus or a pin, and a drawer on phones. It exists only under `next dev` or in a build made with `NEXT_PUBLIC_NAV_PREVIEW=1` (`?nav=sidebar` or the Preview switch); any other build resolves the module to an empty component (`next.config.ts`). The navbar stays the navigation.
- **Tests:** `agentsPage.test.ts` is new (the agents page, where it is announced, and the prototype staying out of production). `home.v181.test.ts` changed on purpose: the strip now comes before the hub, and the agents link sits after "How it works".

### Fifth pass and pre-release check (2026-12-09)

Visual
- **All the mascots change colour together.** One shared clock in `LogoMotion` sets the same tone on the home, sidebar and footer mascots at the same moment.
- **Mascot tones are plain colours.** Each tone is a precomputed table of eleven shades (`brand.css`), no longer derived in the browser with `oklch(from …)` on an animated registered property, which could paint the small mascots black. A change of tone is a short dip in opacity.
- **Resources dot:** icon, rim and glow use the same hover colour, also while it is open.
- **Cursor:** the four spinning dots take the hover colour (`HoverTint` writes `--hc` on `.cur`).
- **Sidebar credit:** the "e" mark is gone; "Made by eterlab" is text.
- **Customize:** the animated background can be bubbles, ripples or gradients (`lib/prefs.ts` `motif`, `components/motion/Motif.tsx`, CSS only). The Customize pill now sits at the far right, after the language pill.

Cost and abuse (found by the pre-release review)
- **RSS feeds** keep their XML in the data cache for an hour. Before, every request read 150 full stories from Firestore and a query string walked past the CDN.
- **`/api/transcribe`** requires same origin and a non-bot client, and counts attempts (8 a minute, 60 a day per client) before the upload is read. The old cooldown was only written after a successful transcript.
- **Groq calls** have `max_tokens`. `/api/analyze` only calls a paid model for same-origin, non-bot requests; `/api/analyze-llm` (called by no page) answers `enabled: false` to anything else.
- **`/api/newsletter/subscribe`** requires same origin and a non-bot client.
- **X posts in the sidebar** come from one static route (`/api/x-feed`, revalidated every two hours) fetched by the client. Read in the layout, the feed made every page inherit its two-hour revalidation and let a build call Buffer many times.

Content
- Privacy page: the browser-storage paragraph describes Customize, the agents notice, session storage and saved flows; X posts are "in the sidebar of every page".
- Public changelog: the line about a "simpler navigation bar" is gone (navigation is the sidebar).
- "Back to top" moves keyboard focus again (it looked for the removed header).
- How it works: the description of the tour video shows only when there is a video.

Release day (2026-12-09)
- **Share images** (the default Open Graph image and the score card) use the v2 wordmark and mascot on the dark Pure Glass canvas; the artwork is rendered from the live components (`scripts/brand/build-og-assets.mjs`).
- **Removed, unused since the redesign:** `components/TopBar.tsx` (its `NavDict` and `NAV_LINKS` moved to `lib/nav.ts`), `ThemeToggle`, `GlassEnhancer`, `AnimatedBackground`, the home's `LatestDaily`, `BenchmarksTeaser` and `AgentReadyFeature`, `lib/blog/latest.ts`, `lib/benchmarks/teaser.ts`, their dictionary keys, the v1.7.0 tour videos in `public/showcase/` and the old WebP logos. Their CSS rules remain (inert).
- README brought up to date; the release date is 2026-12-09.

### Fourth pass before release (2026-12-08)
After the owner's third review. Still v2.0.0, unpublished. It supersedes parts of the third pass below (the mascot's tones, where the agents pill and the "How it works" invitation sit, the marquee's pause button).
- **The approved palette** (`lib/brand/palette.ts`, tokens `--pal-1` … `--pal-8`): the eight colours the wordmark's letters take on hover (mint, orange, violet, blue, pink, yellow, teal, coral) are now the brand's palette, one list mirrored in CSS (test-enforced).
- **Mascot:** it turns through the palette on its own, a random tone every few seconds, never the one it has. The artwork is drawn from one registered colour (`--m-c`, `@property`), so each tone is the exact palette colour (the third pass used a hue filter) and a change fades. The hop and the arm wave play only when the pointer (or a tap) is on the mascot itself; the wordmark keeps its letter wave and its per-letter colours. Reduced motion: mint, still. Browsers without relative colours keep the mint artwork.
- **The colour of hover** (`components/motion/HoverTint.tsx`, `app/styles/accent.css`): whatever the pointer is on takes one palette colour, a different one each time (`--hc`, one delegated passive listener). Every hover rule reads `var(--hc, var(--mint))`, so without JavaScript hover is the accent. Focus, selection and "current" stay the accent.
  - **Home hub:** a dot's icon, rim and glass glow take the colour; so do the children of Resources (edge, glow, pin, name).
  - The rail's links, the top row's pills, the floating pills and the marquee's link follow.
- **Customize** (`components/customize/CustomizePanel.tsx`, `lib/prefs.ts`, `app/styles/customize.css`): a pill next to the language one. Background bubbles on / off; typeface (Promptea's, system, Lora, Atkinson Hyperlegible, JetBrains Mono); hover colour (full palette at random, one fixed colour, or none).
  - Stored in `localStorage` only (`promptea-prefs`), applied as attributes on `<html>` by a head script before paint. Nothing is sent anywhere.
  - Lora and Atkinson Hyperlegible are self-hosted (`app/fonts`, Fontsource, OFL) and not preloaded: a file is fetched only once its face is chosen (or the panel is opened).
  - With the bubbles off the canvas is hidden and its loop does not run.
- **Home:** "First time on Promptea? See how it works" is one centred line of text between the news strip and the hub (it was a pill by the prompt bar). On phones the news strip has a row of its own under the top row.
- **News strip:** the pause / play button is gone; in its place "Read all" links to AI Daily. Headlines still pause on hover and on keyboard focus.
- **Agents pill:** bottom-right, right above the newsletter pill (it measures what the newsletter shows there and lifts itself over it). Icon alone below 1280 px.
- **Sidebar foot:** Promptea's five latest posts on X (the same cached feed as AI Daily's card, `lib/social`: no script of X, no extra upstream calls), the follow link, the credit, and "© year Promptea · version". The posts show while the rail is open and the viewport is at least 820 px tall.
- **Dictionaries:** `nav.customize`, `nav.cz.*`, `nav.xTitle`, `hub.marqueeAll`, `hub.marqueeAllAria` added; `hub.marqueePause` / `hub.marqueePlay` removed (four languages).
- **Tests:** new `customize.v200.test.ts` (palette mirror, random tint, preferences and the boot script, fonts never preloaded, the strip's link, the sidebar's foot); `agentsPage.test.ts` and `home.v181.test.ts` changed on purpose.
- **Known:** the news strip has no pause control for touch screens any more (it stops under `prefers-reduced-motion`). The mascot's tones need `oklch(from …)` and `@property` (Chrome 119+, Safari 16.4+, Firefox 128+); older browsers show it mint.

### Third pass before release (2026-12-08)
After the owner's second review. Still v2.0.0, unpublished. It supersedes parts of the second pass above.
- **The sidebar is the navigation** (`components/SideNav.tsx`, `app/styles/sidenav.css`): the prototype replaced the navbar pill. A 68 px icon rail that widens on hover, focus or a pin; a drawer below 1024 px. No flag, no alias and no `components/nav-preview/` any more. `components/TopBar.tsx` stays in the repo, unrendered (`NAV_LINKS` and the dictionary type still come from it).
  - The rail ends with the link to X and "Made by eterlab" (`nav.madeBy`, four languages).
  - The language switcher left the rail: it is a glass pill at the right of the top row, next to the news strip on the home page.
- **News strip:** unchanged in content; it now runs from the rail (or the menu button on phones) to the language pill.
- **Mascot, always mint.** The greyscale-at-rest of the second pass is gone. Each hover or tap moves it to the next tone (orange, violet, blue, pink; a hue filter over the same artwork), it keeps turning while the pointer stays and returns to mint when it leaves. The calm idle loop now runs on every logo (it is composited), paused off-screen.
- **Wordmark:** each letter takes a colour of its own while the pointer is on it and fades back to ink. CSS only.
- **Mint is the colour of attention** (`app/styles/accent.css`, tokens `--mint*`, `--ring`): the focus ring, the field being typed in, selected tabs / chips / the current page, and what the pointer is on (an edge, an underline, an arrow, an icon), in every section. Grey stays the motif: surfaces, text and primary buttons do not change. One file, imported last, so it can be tuned in one place.
- **Home hub:** hovering or focusing a dot colours its icon mint (the icon only).
- **Agents entry:** the pill left the home page. It floats in the bottom-left corner of every page (the newsletter pill has the bottom-right one), is a server-rendered link, can be hidden, steps aside at the footer and is the icon alone on phones (`components/agents/AgentsPill.tsx`).
- **"How it works":** from a small link under the prompt bar to "First time on Promptea? See how it works", a pill in the row of the prompt bar's title.
- **Tests:** `home.v181.test.ts` (the navigation is the sidebar; the new reading order) and `agentsPage.test.ts` (the floating pill, no prototype left, the mint accent, the mascot's tones) changed on purpose.
- **Known:** without JavaScript the drawer cannot open on phones; the footer's sitemap and the home hub carry the same links.

## Hotfix on v1.9.3 — 2026-12-02: the AI labs as suggested sites, and the report summary's wording

- **Suggested sites:** `anthropic.com` and `openai.com` join the five of v1.9.2 (`components/agentReady/DropCanvas.tsx`), to test the score against the two AI labs' own home pages. On 2026-12-02 they score 39 (core 71, emerging 4) and 35 (core 63, emerging 4). Their findings were checked by hand: neither home page has JSON-LD, llms.txt, an API catalog, rules per AI bot or markdown on request. Their documentation sites carry those signals instead: `docs.claude.com` scores 69 and `developers.openai.com` 56.
- **The AI summary of the PDF report:**
  - It names the two halves in lower case mid-sentence. The first summary in production wrote "Las Señales básicas", copying the interface label.
  - It writes numbers exactly. That summary wrote "17 puntos abiertos" for 17.5.
  - Both are rules in `lib/agentReady/reportAi.ts` (`reportDynamicRules`, `REPORT_SYSTEM`), pinned in `agentReady.tiers.test.ts`.

## v1.9.3 — 2026-12-02

**The Agent-Ready score comes in two parts: core signals and emerging ones.** One PR; the report is [`docs/release/v1.9.3/release-report.md`](./docs/release/v1.9.3/release-report.md). The prompt flow v2 and the npm package move to v1.9.4.

### Why
- On the same 21 checks promptea.me scored 100 and vercel.com 83, which read as "Promptea is a better site than Vercel". Promptea scores 100 because v1.9.0 implemented every check, the emerging ones included (WebMCP, Content-Signal, an AI catalog with MCP, Agent Skills). Vercel is solid on everything long established and has not adopted those yet. One number could not say that.

### The two parts (`lib/agentReady/weights.ts` `CHECK_TIER`, `lib/agentReady/score.ts` `tierScores`)
- **Core signals, 52 points:** standards the web has used for years. Text without JavaScript, semantics, meta tags, page weight, JSON-LD and schema.org types, Open Graph, robots.txt, a sitemap.
- **Emerging signals, 48 points:** conventions written for agents since 2023. Markdown negotiation, `.md` twins and their announcement, llms.txt, the API catalog, OpenAPI published for agents, MCP, WebMCP, Agent Skills, rules per AI bot, Content-Signal, discovery `Link` headers.
- Each part is scored 0–100 over its own points. The total, the levels and every stored audit are unchanged: the split is derived from the checks on every read, so audits saved before v1.9.3 show it too.
- With the scans of 2026-12-02: vercel.com 83 = core 97 + emerging 67; developers.cloudflare.com 95 = 93 + 96; eterlab.co 87 = 100 + 73; stripe.com 56 = 91 + 18; promptea.me 100 = 100 + 100.

### Where it shows
- **The result** (`components/agentReady/TierSplit.tsx` in `ScoreStage`): two cards under the level, each with its score, points, a bar and one line on what it covers. Hovering one lights its segments on the ring.
- **Findings:** a card's detail says which part its check belongs to.
- **The PDF report:** the two cards under the level; the 21-check table tags the emerging ones. The rule-written summary says where the gap is when core is at least 80 and emerging trails it by 20 or more. The model gets `tiers` and each check's part, and is told not to present a gap in emerging signals as a weakness of the site.
- **MCP:** `get_audit` and `recheck` return `tiers`, and each check line carries its `tier`.
- **The reference section and its markdown twin:** "What the score measures" gives the points of each part and tags the emerging checks. The FAQ gains "Why does the score have two parts?". "Does the audit use AI?" now says the one place AI writes: the PDF report's summary, from the scan's numbers.

## v1.9.2 — 2026-12-02

**Agent-Ready's person view draws the site again, the suggested sites span the scale, and every public route that touches Firestore has something in front of it.** One PR; the report is [`docs/release/v1.9.2/release-report.md`](./docs/release/v1.9.2/release-report.md). The prompt flow v2 and the npm package move to v1.9.3.

### The person's side of the stage shows the site (`components/agentReady/DualView.tsx`, `lib/agentReady/preview.ts`)
- **Why:** since v1.9.1 the side showed the live site only when the site allows framing. Most well-known sites refuse it (`X-Frame-Options`, CSP `frame-ancestors`): Promptea, Vercel and Stripe all do, so the side showed an outline. A framable site could also stay blank, because its frame was `loading="lazy"` under a clip and a transform.
- **Three modes:** *live* (the site allows framing: the site itself, as before, without `loading="lazy"`); *render* (it refuses, and its HTML has content: that HTML drawn with `srcdoc` in a frame with `sandbox=""`, so no scripts, forms, popups or navigation, and an opaque origin); *schematic* (an app shell that is nearly empty without JavaScript, or a render that cannot be had).
- **The render** keeps the page's CSS and images and drops scripts, `<base>`, meta refresh/CSP, preload/prefetch links and the manifest. It gets a `<base href>` to the audited page, so its relative CSS and images resolve, and `no-referrer`, and is capped at 600,000 characters.
- **A fresh scan** carries the render in its `done` event: no extra request, and it is not stored in the session.
- **A saved audit opened later** asks `GET /api/agent-ready/preview/<session id>` once the stage is in view. The route answers only:
  - for a saved session (the URL comes from the session, never from the request);
  - to this site's own pages (`Sec-Fetch-Site: same-origin`).
  
  It does one field-masked read (under 1 KB), then fetches the site through `safeFetch`, behind 12 requests per client and 10 per host per minute. The render is cached 10 min per instance and 15 min in the browser, and goes back as a JSON string, never as a page of this origin.
- **The caption** counts images with alt text as the score does, without the decorative ones (`humanView.decorativeImages`; audits saved before read it as 0).

### Suggested sites (`components/agentReady/DropCanvas.tsx`)
- `promptea.me`, `vercel.com`, `eterlab.co`, `developers.cloudflare.com` and `stripe.com`. They span the scale on purpose: a third party that scores near 100 is what makes Promptea's own 100 credible.

### An open result follows its session with one small read (`components/agentReady/AgentReadyStage.tsx`)
- **Before:** every open result, including a tab left open, read the whole session document from Firestore every 8 s, with no end.
- **Now:**
  - it peeks: `GET /api/agent-ready/session/<id>?view=peek`, a field-masked read of under 1 KB;
  - the delay grows from 8 s to 60 s;
  - it stops after 15 min without a change, or while the tab is hidden, and resumes on focus;
  - the full session is read only when it changed.

### Public writes are gated (`lib/publicWrite.ts`)
- `/api/telemetry`, `/api/telemetry/session`, `/api/telemetry/app` and `/api/feedback`: a bot gets `200 {skipped: "bot"}` and nothing is written. A client is capped per minute (30, 10, 60 and 20). Before, only two of the four skipped bots, and none had a limit.
- `/api/match`: 30 a minute per client. Bots still get the result (the matcher is in `openapi.json` for agents), but no event is recorded.
- `/api/newsletter/unsubscribe`: 20 a minute per client.

### Guard rails (`lib/__tests__/firestore.guards.test.ts`)
- Only five allow-listed server modules may import `listAllPublishedArticles` (the full AI Daily stories): the SEO loaders, the feeds and the weekly newsletter.
- Every `app/api` route that touches Firestore must have a limiter, the public-write gate, a secret, a cooldown or `export const revalidate`. A new bare route fails the suite.
- The session follower's bounds are pinned: peek, back-off, stop, no `setInterval`.

### Development
- Vitest and ESLint skip agent worktrees under `.claude/`. Vitest ran every suite twice plus the worktree's dependencies' tests, and `eslint` reported 1,428 errors that were all in a worktree.

## Hotfix on v1.9.1 — 2026-12-01: AI Daily stops reading Firestore on every request

**Why:** Google Cloud billed USD 6.13 for November 2026, the first charge ever (89% Firestore egress, 11% reads). Firestore Query Insights over 30 days: `blog_posts … LIMIT 400`, the AI Daily index, was 2.02 M of 2.68 M reads (75%). `/[lang]/blog` and `/[lang]/blog/tech` read `searchParams`, so they render on every request (`private, no-store`). Each render downloaded every published story in full (~158 × ~22 KB, about 3.4 MB from São Paulo), and crawlers (Tencent, Meta, datacenters) walked the filter and page URLs. Without the fix December was on course for USD 14–20.

- **Cached, field-masked listing rows** (`lib/blog/cached.ts`, `listPublishedCards` in `lib/blog/server.ts`). The index and the home read rows from the Next data cache (1 h, tag `blog-listings`), shared by every function instance. A row reads only what a card shows: one language's text, every locale's slug and the story fields. No sources, no digest items, no other language's body. The publish route expires the tag on a new story, so it is listed right away.
- **Home:** the news strip and latest stories come from the same cached rows. A home regeneration no longer queries Firestore.
- **ISR for stories, weekly editions and OG images:** `generateStaticParams` returning `[]` on `/[lang]/blog/[slug]`, its `opengraph-image` and `/[lang]/blog/weekly/[date]`. They rendered on every request (`private, no-store`). React `cache()` now makes metadata and the page share one read.
- **Routine health check** reads two fields (`edition`, `publishedAt`) instead of 150 full stories.
- **robots.txt:** the AI Daily filter permutations (`?q=`, `?company=`, `?edition=`, `?category=`, `?from=`, `?to=`, `?sort=`) are disallowed. They are `noindex` search results. The unfiltered `?page=N` archive, the sitemap and the feeds keep every story reachable.

## v1.9.1 — 2026-11-28

**Agent-Ready as one journey, an executive report you save as a PDF, Agent-Ready featured on the home page, and what production showed after v1.9.0.** One PR per topic (#69 to #74); this release PR bumps the version and carries the report: [`docs/release/v1.9.1/release-report.md`](./docs/release/v1.9.1/release-report.md). The prompt flow v2 and the npm package move to v1.9.2.

### Agent-Ready, redone (`/[lang]/agent-ready`, #72)
Same function, same data; how it looks and feels changed.
- **The scan becomes the score.** One block from the first request to the result: a ring of 21 segments, one per check and as long as the points the check is worth. It fills during the scan and the number settles in its centre. It replaces the grid of request nodes, the category lanes and the dial. From the keyboard it is one tab stop (arrow keys to move, Enter to go to the finding's card).
- **Two readers, one stage.** The live site (loaded when the stage comes into view; a schematic when the site refuses to be framed) and what an agent reads share a full-width stage with a lens between them: drag it, move it with the arrow keys, or use the three presets.
- **The cost of reading the page is the headline:** three numbers and the saving.
- **Findings as one-line cards**; what a finding means, its effort, reordering and "mark done" are behind the card's own disclosure. The plan numbers its slots and shows where to drop.
- **A terminal to close**, with the agent's progress next to it.
- A rail of five steps stays on top of the result. "How it works", "What the score measures" and the FAQ are folded (still in the HTML, the markdown twin and the JSON-LD).
- No new dependency: JS +3 KB, CSS +3 KB, same LCP. The result is 28% shorter at 1280 px.
- Fixed while measuring: a saved audit (`?s=…`) never reopened in development (an effect guard that Strict Mode defeated), and opening a saved audit shifted layout (CLS 0.07 to 0.18).
- `scripts/release/agent-ready-qa.mjs`: 38 checks (CLS, overflow at four widths in three themes, keyboard, reduced motion). `agent-ready-shots.mjs`: before/after captures.

### Executive report (`/[lang]/agent-ready/report`, #73)
- A button on the result opens a printable sheet: Promptea's mark, the score on the ring, an executive summary, what already works, the priorities, the next steps, the score by category, what the page costs an agent to read, the fix plan and the 21 checks. "Save as PDF" is the browser's print dialog: no PDF library, selectable text, Chinese with the system's fonts.
- The summary is written by Claude through `lib/ai/claude.ts`, as a new feature `report`: same monthly and daily cap, fail-closed, cached system prompt, 6 per visitor per day (`AI_REPORT_USER_DAILY_LIMIT`), Sonnet 5.5 by default (`AI_REPORT_MODEL`). About USD 0.01 per report (estimated). It is saved in the audit's session, one per language; a re-scan drops it.
- The model is given derived facts only (score, statuses, points, result codes, numeric evidence). Nothing from the audited page's text, and not its address. Its answer is validated by schema and against the audit.
- Without AI (no key, turned off, cap reached, quota used, provider error, invalid answer, a bot) the report still comes out, with a summary written by rules, and it says so.
- `scripts/release/agent-ready-report.mjs` runs it end to end in the four languages and saves the PDF.

### Agent-Ready on the home page (#74)
- A block of its own instead of a fourth quiet link: one line, three facts, one call to action and a 16:10 frame with an illustration of the result.
- The frame is where the walkthrough video goes: fill in `lib/agentReady/walkthrough.ts` and it replaces the illustration at the same size. A server component; no JavaScript added to the home page.

### What production showed (#70)
- **MCP Server Card at `/.well-known/mcp/server-card.json`**, the path scanners probe, carrying the SEP-2127 fields plus the shape Cloudflare's scanner validates (`serverInfo`, a transport endpoint, `capabilities`). The canonical card stays at `/api/mcp/server-card`.
- **Agent Skills index** at `/.well-known/agent-skills/index.json` (Agent Skills Discovery RFC v0.2.0) with one skill, `promptea-agent-ready`; the digest is of the exact bytes served. The `api.skills` fix recipe now carries the real `$schema` and `type`.
- **WebMCP on the home page:** the prompt form declares the tool `analyze_prompt` (`toolname`, `tooldescription`, `toolparamdescription`) and registers it through `document.modelContext.registerTool`.
- **The audit's image rule:** an image declared decorative (`alt=""`, `role="presentation"`, `aria-hidden`) no longer counts as an image without alt text. A scoring-rule change: it is what made `content.semantics` partial on Promptea's own home page.
- **Markdown twin of the AI Daily index** (`/es/blog.md`, `/en/blog.md`), advertised and negotiated.
- Fixed: `/blog/tech` and `/blog/weekly` answered 404 to a client asking for markdown.
- `seo:check`: 8 new checks.

### The home page ends where the footer ends (#69)
- The home page (and `/blog`) kept scrolling about 2,300 px past the footer: the visually hidden dates of the X feed's posts were positioned against the page instead of the feed's scroll box. One line of CSS.
- `scripts/release/scroll-end.mjs` fails when the document is taller than the end of the footer.

### Operations (#71)
- `docs/ops/firestore-ttl.md`: the exact steps for a Firestore TTL policy on `agent_audits`, `agent_audit_quota` and `ai_quota`. Not applied: it is production configuration.

---

## v1.9.0 — 2026-11-27

**Agent-Ready — an audit of how ready a site is for AI agents, saved as a session that the owner's coding agent reads through Promptea's MCP server — and Promptea itself made easier for agents to read.** Built as stacked PRs by topic (#60 to #64); this release PR bumps the version and carries the report: [`docs/release/v1.9.0/release-report.md`](./docs/release/v1.9.0/release-report.md).

### Agent-Ready (`/[lang]/agent-ready`, #64)
- A canvas that takes a site by drag and drop (a link, an example chip, or a sitemap/HTML file read in the browser), the scan drawn live as a pipeline, a score dial, a side-by-side "what a person sees / what an agent reads" view with token costs, and a findings board where findings are dragged into an ordered fix plan.
- Drag and drop is `@dnd-kit` (pointer, touch, keyboard, screen-reader announcements); every move also has a button. Semantic tokens only (Aqua, Metro, Glass), animations only under `prefers-reduced-motion: no-preference`, reserved heights (CLS 0).
- "Let your agent fix it": one command for Claude Code, Codex or Cursor with the session's MCP address; progress updates live. The copyable prompt stays as the fallback.
- In es/en/pt/zh. Registry entry (sitemap, hreflang, `llms.txt`), markdown twin, `WebPage` + `FAQPage` JSON-LD, a fourth action on the home page, a link in the navigation (tighter between 1280 and 1920 px so it does not overlap the logo), a section in `/privacy`.
- Vercel Analytics: `Site Audited {lang, level}`, `Agent Connected {lang, client}`.

### The engine (`lib/agentReady/`, #61)
- 21 deterministic checks in six categories that add up to 100: content 25, markdown 20, structured data 20, API & MCP 15, bot access 10, discovery 10. `llms.txt` is worth 3. Refusing training crawlers costs nothing; blocking the fetchers that act for a person fails the check. No LLM.
- `net/safeFetch.ts`, the scanner's only network door: http/https on default ports, no credentials, the host resolved once and every address required to be public (loopback, private, link-local, CGNAT, documentation, multicast, IPv4 hidden in IPv6), the socket opened to the vetted address, redirects followed by hand and re-vetted, byte and time caps.
- A fix per check for Next.js App Router and a generic stack, with files, code and an acceptance command. The catalog is static; only the vetted origin is interpolated.

### Sessions and the scan API (#62)
- `POST /api/agent-ready/scan` (same-origin browsers only; 5/min per client and 6/min per audited host per instance; 25/day per client in Firestore) streams the scan as NDJSON and saves it.
- A session: a 128-bit id, 14 days (checked on read; `expiresAt` is a Timestamp for a TTL policy), no IP, no user agent. `GET`/`PATCH /api/agent-ready/session/[id]` read it, reorder the plan and mark progress.

### Promptea's MCP server (#63)
- `/api/mcp/[session]`: stateless Streamable HTTP with `mcp-handler` 2.4 and MCP SDK v2. Tools: `get_audit`, `list_fixes`, `get_fix`, `mark_fix_done`, `recheck`. No tool takes a URL or a session id; `recheck` re-scans only its session's page, at most 30 times.
- What leaves through MCP is derived facts and Promptea's own recipes, never the audited page's text.
- Discovery: a Server Card (SEP-2127) at `/api/mcp/server-card`, and the AI catalog (ARD) at `/.well-known/ard.json` and `/.well-known/ai-catalog.json`.

### Promptea for agents (#60)
- `Accept: text/markdown` on a page returns its markdown twin at the same URL (`Vary: Accept`; `?format=html` opts out). Pages send `Link` headers to `llms.txt`, the API catalog, the AI catalog, the sitemap and their twin.
- New twins: `/analyzer.md`, `/best-ai.md`, `/flow.md`.
- `robots.txt` declares `Content-Signal` (search, ai-input, ai-train), derived from the crawler policy; it is now a text route.
- `/.well-known/api-catalog` (RFC 9727) and `/api/openapi.json` for the public benchmarks endpoint.
- `seo:check`: a new `agents` group (36 checks).

### Dependencies
- `mcp-handler` ^2.4, `@modelcontextprotocol/server` ^2, `@dnd-kit/core` ^6.3, `@dnd-kit/sortable` ^10, `@dnd-kit/utilities`.

---

## v1.8.9 — 2026-11-22

**Prompt flow — a main task split into a tree of prompts — Claude behind a hard spend cap, and the fixes from a review of v1.8.8.** Report and the owner's steps: [`docs/release/v1.8.9/release-report.md`](./docs/release/v1.8.9/release-report.md).

### Prompt flow (`/[lang]/flow`)
- Write a big task; get back 2–6 steps, each with a ready-to-paste prompt, what it hands over, and the best AI for it. The main task sits on top; steps that don't need each other share a row (parallel branches, drawn with connectors); a step that needs earlier results comes below them and says which (`[Output of step N]` placeholders in the prompts).
- The interaction pattern comes from agent orchestrators such as Orca (a coordinator task that fans out to workers); the design, names and assets are Promptea's own. Options and decision: [`docs/release/v1.8.9/flow-design.md`](./docs/release/v1.8.9/flow-design.md).
- **Planner**: Claude Haiku 5.5 through `lib/ai/claude.ts` (JSON-schema output, cached system prompt, `max_tokens` 3,500, effort `low`). **Routing**: each step goes through the deterministic "Find the best AI" matcher, so it costs nothing and gives a reason. **Fallback**: without AI (no key, cap reached, quota used, provider down, unusable answer, a crawler) the engine builds a basic plan from four templates (code, writing, research, general), each with a parallel branch, and the page says why.
- Per step: copy the prompt, take it to the analyzer (handoff with its routed target and model), mark it done (progress bar). "Copy the flow" exports Markdown. The flow survives a round trip to the analyzer (sessionStorage); nothing is stored on the server.
- Third mode in the switcher, a "Flow" link in the navigation, a third action on the home page, all in es/en/pt/zh. `CORE_PAGES` entry (sitemap, hreflang, `llms.txt`), `WebPage` + `FAQPage` JSON-LD from visible text, a methodology section, links from How it works and About, `seo:check` key path.
- Vercel Analytics: `Flow Created {lang, source}`; copying a step is `Template Copied {source: "flow"}`.

### Claude and the spend cap (`lib/ai/`)
- `pricing.ts`: Claude Haiku 5.5 $0.10/$0.50, Claude Sonnet 5.5 $2/$10, Claude Opus 5.5 $4/$20 per MTok, cache writes 1.25×, cache reads 0.1× (Haiku) / 0.05× (Sonnet, Opus); unknown ids priced as the dearest. Costs in integer micro-dollars.
- `budget.ts` + `budgetStore.ts`: a Firestore ledger. Each call reserves its **worst case** (every input byte as a cache-write token + the full `max_tokens`) in one transaction against the monthly stop (`AI_MONTHLY_BUDGET_USD` × `AI_BUDGET_SAFETY_RATIO` = $90 of $100 by default), the daily cap ($6) and the visitor's daily quota (12 flows, 40 rewrites; hashed IP), then settles to the real `usage`. Error answers are refunded, timeouts keep the reservation; the ledger only over-counts. Fails closed without Firestore. `AI_FEATURES_ENABLED=0` is a kill switch.
- The analyzer's Anthropic refiner/judge now goes through the same guard (`budget_exhausted` fails over to the next provider), and `/api/analyze` never calls an LLM for crawlers.
- `POST /api/flow`: same-origin only, 6/min per client, no AI for crawlers or requests without `Origin`. `GET /api/internal/ai/usage` (Bearer) shows the month's spend, caps and tokens.
- `.env.example` (new, committed) lists every variable. `/privacy` now says what the AI features send to Anthropic/Groq and which counters are kept.

### Fixed (from a review of v1.8.8)
- Chinese AI Daily stories always read "1 minute": `wordCount` split on spaces. Han characters now count at 1.7 per word (the engine's rule).
- The weekly digest under `/zh` showed English titles although the routine writes `titleZh`.
- Publishing a story with Chinese text did not return its `/zh` URL (which the routine prompt checks) and did not ping IndexNow for it.
- `/zh/blog` dropped its structured data even once it is its own canonical; the Blog node's `inLanguage` was the bare `zh`.
- A failed Resend send used up the day's alert claim, so the overdue routine was only reported the next day; `?dryRun=true` sent a real mail.
- `name@example.com` (the `/zh` form placeholder) and the other RFC 2606 example domains were accepted and mailed; the cleanup script's private-key fix replaced a newline with a newline.
- The v1.8.8 changelog said Chinese stories publish "from November 21"; none had by the 22nd (it starts when the new routine prompts are pasted).
- The multimodal guide still named Kimi K3 as the current Kimi.

---

## v1.8.8 — 2026-11-20

**AI Daily in Simplified Chinese, routine health and a daily alert, the newsletter's test addresses out, Kimi K3.1 Pro, a QA pass of `/zh`, tweets measured by UTM, and firebase-admin 14.** Built as separate PRs by topic (#50 to #55 and #57); this release PR bumps the version and carries the report: [`docs/release/v1.8.8/release-report.md`](./docs/release/v1.8.8/release-report.md).

### AI Daily in Chinese (#57)
- Every story can carry Simplified Chinese as an optional third locale (`locales.zh`, same fields as en and es; the server checks it is the same story and actually Chinese). The three AI Daily routines write it once their new prompts (in `docs/editorial/routines/`) are pasted in (corrected in v1.8.9: no Chinese story had been published by 2026-11-22); if the Chinese part does not validate, the routine drops it and publishes en/es, so zh never costs a story.
- Under `/zh`, a story with Chinese text is a page of its own: self canonical, `zh_CN`, hreflang es/en/zh, sitemap, `.md` twin. Stories without it (everything before) keep showing in English with a notice. `/zh/blog` and `/zh/blog/tech` become their own index once they have a Chinese story; the home and the marquee mark the language story by story.
- The weekly digest and the newsletter stay es/en; `/pt` keeps reading the English edition.

### Routine health and alert (#50)
- `lib/ops/routineHealth.ts` turns each routine's last output into a verdict: daily (Mon–Fri, 2 empty runs allowed), morning (Mon–Fri, 4), tech (daily, 3), weekly (Sat and Sun, 1) and the newsletter (Mondays, 0). Each slot gets 3 h of grace.
- `GET /api/internal/routines/health` (Bearer `ROUTINE_HEALTH_SECRET` or `CRON_SECRET`) is read-only.
- `GET /api/internal/routines/alert` runs from Vercel Cron at 16:00 UTC and mails `ROUTINE_ALERT_TO` once per day while something is overdue (`?dryRun=1` never sends).
- Why: the newsletter went three Mondays without mailing (26/10, 2/11, 9/11) and nobody noticed. AI Daily Tech's three empty days (14–16/11) were valid, but they looked the same as a failure.

### Newsletter (#50)
- Reserved TLDs (`.test`, `.example`, `.invalid`, `.localhost`) and Promptea's QA mailboxes (`test-qa-*@promptea.me`) are never mailed (`counts.excluded`) and the subscribe form refuses them. `NEWSLETTER_EXCLUDED_RECIPIENTS` adds more.
- `scripts/newsletter/exclude-test-subscribers.mjs` marks them unsubscribed (dry run by default; never deletes).

### Models (#52)
- **Kimi K3.1 Pro** (`kimi-k3.1-pro`), verified on Moonshot's own pages, is the default Kimi. Kimi K3 is now legacy, like GPT-6 Sol.
- **GPT-Image-2.6 Sunburst and Flare** exist (OpenAI, 2026-11-04) but are not added: they are image models and the registry has no image target. Details: [`docs/release/v1.8.8/models-verification.md`](./docs/release/v1.8.8/models-verification.md).

### Chinese (#53)
- QA of v1.8.7 `/zh`: `i18n-qa` 66 loads with 0 failures; all 72 `/zh` URLs checked with 407 internal links and 0 broken; `seo:check` 1,379/1,379 local and 1,359/1,359 in production; `engine-qa` 104/104.
- The newsletter email placeholder under `/zh` was English (`your@email.com`); it is now `name@example.com`.
- `docs/i18n/zh-review.md` and `pt-review.md` now open with a brief in the reviewer's language.

### Tweets measured in Analytics (#54)
- `lib/analytics/utm.ts`: `utm_source=x`, `utm_medium=social`, `utm_campaign=tweets-<Monday>`, `utm_content=<tweet type>`.
- The weekly tweets task gets a new prompt ([`docs/social/weekly-tweets-routine.md`](./docs/social/weekly-tweets-routine.md)): 2–3 tweets a week link to dated content (an AI Daily story or a model's analysis on Benchmarks), and every link carries UTM.

### Operations (#55)
- [`docs/editorial/tech-daily-routine-status.md`](./docs/editorial/tech-daily-routine-status.md): AI Daily Tech has been enabled since 14/11 and published 4 stories by 19/11. Several sources are still blocked by the environment's network.
- [`docs/ops/routine-incidents-2026-11.md`](./docs/ops/routine-incidents-2026-11.md): the newsletter's live step on 26/10, 2/11 and 9/11 was blocked by the routine's own permission classifier.
- [`docs/ops/secrets-rotation.md`](./docs/ops/secrets-rotation.md) and `scripts/ops/verify-secrets.mjs`: how to rotate `BLOG_PUBLISH_SECRET` and `NEWSLETTER_SEND_SECRET`, and how to verify them without publishing.

### Dependencies (#51)
- `firebase-admin` 13.6 → 14.5.1, plus `@fastify/busboy` and `source-map-js` updated within range. `npm audit --omit=dev` goes from 18 warnings (3 critical) to 0. `npm run test:firestore` runs the site's Firestore code against the emulator: 5/5 on both versions.

---

## v1.8.7 — 2026-11-16

**Simplified Chinese (`/zh`) as a fourth language, Promptea's own X feed, a newsletter card that every visitor actually sees, and an analysis of each model on Benchmarks.** Built in two PRs: part A (X feed, newsletter, Benchmarks, QA) and part B (Chinese), which bumps the version. Evidence and the owner's open items: [`docs/release/v1.8.7/qa-report.md`](./docs/release/v1.8.7/qa-report.md).

### Chinese (Simplified), the fourth language
- **`/zh` for readers in mainland China.**
  - Browsers in `zh`, `zh-CN`, `zh-SG` or `zh-Hans` land there.
  - Traditional Chinese (`zh-TW`, `zh-HK`, `zh-MO`, `zh-Hant`) goes to `/en`: 6 visits in 30 days, and Simplified text reads as a mistake to them.
  - `<html lang="zh-CN">`, `og:locale` `zh_CN` and hreflang `zh-Hans` + `zh-CN` + `zh`.
  - The sitemap, `/zh/llms.txt`, `llms-full.txt`, the `.md` twins and the feeds include it, all driven by `LANGS` in `lib/domain.ts`.
  - The language switcher has four options (ES | EN | PT | 中文) and stays on one row on phones.
- **What is translated.**
  - The whole interface: `zh.json`, with the same keys as es/en/pt.
  - The analyzer's and "Find the best AI"'s messages.
  - The 11 model pages, 8 landings, 20 glossary terms, 6 prompt packs and the static pages.
  - 13 of 64 guides: the six for Chinese models (DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao) and the most-read ones.
  - The translations were written by AI. Native review package: [`docs/i18n/zh-review.md`](./docs/i18n/zh-review.md). Terminology: [`docs/i18n/zh-glossary.md`](./docs/i18n/zh-glossary.md).
- **What is not translated, on purpose.**
  - AI Daily and the weekly digest: English with a notice under `/zh`, and out of the zh sitemap and hreflang.
  - 51 guides: English with a notice, canonical → the English original, and out of the zh sitemap, hreflang and `llms.txt`.
  - The newsletter: the form preselects the English edition, says there is no Chinese one, and records `uiLang: "zh"`.
- **Typography.**
  - The system's Chinese fonts under `:lang(zh)` (PingFang SC, Microsoft YaHei, Noto Sans SC…); no CJK web font is downloaded.
  - Taller line height, strict line breaking, and no synthetic italics (emphasis is bold).
  - When code joins two strings, Chinese gets full-width punctuation with no space (`PUNCT` in `lib/domain.ts`), in the UI and in the `.md` twins.
  - Share and Open Graph images keep Latin text (`imageLang()`): `next/og` has no CJK font, and Han characters would render as empty boxes.
- **Engine 2.5.0** (full localization, option A):
  - every engine string has a Chinese version;
  - prompts written in Chinese are detected by their share of Han characters and counted by characters (Han ÷ 1.7 per word);
  - they are matched with a Chinese vocabulary (`lib/engine/zh.ts`), so a Chinese prompt gets the same task type, findings and score from any of the four interfaces;
  - 24 Chinese calibration cases score within ±6 of their Portuguese twins, and the 104 es/en/pt cases did not move;
  - image prompts are composed in English, as in Portuguese (`meta.optimizedPromptLang = "en"`);
  - "Find the best AI" has Chinese detectors (`RUBRIC_VERSION` 2026-11-16.1);
  - the Groq coach and the judge answer in zh-CN.

  Contract: [`docs/engine-contract.md`](./docs/engine-contract.md) §E. Audit: [`docs/engine-audit.md`](./docs/engine-audit.md) §10.

### Fixed
- **Guide hreflang with four languages.** A guide translated to Portuguese but not to Chinese announced only es/en in its `<head>`, while the sitemap listed es/en/pt. Fixed with `pageMetadata({ locales })` and a regression test that calls the page's real `generateMetadata`.
- **Strings hardcoded in English in every language**: the `/changelog` `<h1>`, the footer's Changelog and Benchmarks links, the Marketing / Image / Data pack names, the glossary buttons on `/models` and the "preview" badge.
- Claude Opus's design direction listed "pill-shaped buttons" or "a cream background" as patterns to avoid even when a Chinese prompt asked for them (`frontendAvoid` now knows the Chinese terms).

### X feed: Promptea's own, no third-party widget
- **The card no longer loads Elfsight.** The Elfsight widget loaded ~165 KB of third-party script, and its free plan (200 views a month) was at 141/200. The card is now rendered by our server from **Buffer**, the tool Promptea's posts are published with. Buffer keeps every sent post with its text, its date and its link on X. The card shows up to 10 posts as text, with a relative, localized date and a "View on X" link on each. Its box has a fixed height (no layout shift). It works without JavaScript and the browser makes no request to X or any third party. Decision record (Buffer vs. X's oEmbed vs. the X API, costs and terms): [`docs/release/v1.8.7/x-feed-decision.md`](./docs/release/v1.8.7/x-feed-decision.md).
- **Sources** (`lib/social/`): `BUFFER_API_KEY` (new, secret, server-only) → `X_FEED_POST_URLS` (a hand-kept list read through X's public oEmbed JSON, no key) → none. The result is cached for 2 h for the whole site, about 360 Buffer calls a month, within the free plan. With no source, or when it fails, the card shows one sentence and the "Follow us on X" button, never an error. `X_FEED_DEV_FIXTURE=1` shows fictitious posts in development.
- **Sanitizing**: only x.com/twitter.com status links, rebuilt canonically. Text is plain (no control or bidi characters, 600 characters at most). Links are made only for `https` URLs, `#hashtags` and `@mentions`, with `rel="noopener noreferrer nofollow"`.
- **Every trace of Elfsight removed**: the component, `NEXT_PUBLIC_ELFSIGHT_X_WIDGET_ID`, the "X feed (Elfsight)" styles, the dictionaries' privacy note, the `/privacy` section (now describes what happens: in all languages), the headers comment and `scripts/release/xfeed-check.mjs` (rewritten for the new card).

### Side column and the newsletter card
- **Newsletter first, X below**, on the home page (desktop and phones) and in AI Daily.
- **The floating "Join our newsletter" card now opens for any visitor who has not said no**, 5 s after entering. Reproduced in production with a clean and a returning Chrome profile: since v1.8.1 it opened once per browser, ever, so after its first appearance every visit got only the pill, and AI Daily never showed it. New rules (`lib/newsletter/prompts.ts`, documented in the README):
  - closing the card keeps the pill and pauses the card for 7 days, a pause shared with the AI Daily exit modal;
  - subscribed means never again;
  - it appears on every public page, AI Daily included;
  - it never covers a text box, a primary button or the footer links. It uses the compact row when only that fits, or waits until the visitor scrolls. On the analyzer and best-ai it collapses to the pill as soon as the visitor types;
  - it is never stacked with the exit modal or with an in-page form.
- The AI Daily dock loses its mobile bar: on phones the same card replaces it. Its desktop card counts as an in-page form.
- New check: `scripts/release/newsletter-check.mjs`, covering pages × widths × stored states, read-only outside localhost.

### Benchmarks: analysis and comparison per model
- **Any model opens its analysis**: its name in the bars, the table, the frontier view and the matrix, or a point of the scatter. The analysis is an accessible dialog (focus trap, Esc, focus returned; a bottom sheet on phones) with:
  - provider and price;
  - whether it is "frontier" and in which benchmarks;
  - a chart of its rank in every benchmark it appears in (SVG, `role="img"` with a description and an equivalent table), with each score in its own metric;
  - where it stands out, and what those benchmarks measure and their limits;
  - links to Promptea's guide for the family and to "Find the best AI".
  - `#m=<model>` opens it on load.
- **Compare up to four models**: "Compare" checkboxes in the table, the frontier cards and the matrix. The comparison shows grouped bars on each benchmark's own scale for the benchmarks they share, a table, prices and cost per point. It says plainly when they share none. `#c=<a>,<b>` keeps it.
- **"Frontier models" leads with a quick comparison** of the top 6 of the Intelligence Index, with direct access to each analysis and "Compare the top 4".
- `lib/benchmarks/model.ts` is pure and tested, and was checked against the production snapshot: 1,301 rows, 23 benchmarks and 224 models equal to the tables and to `/api/benchmarks`. No route per model, deliberately: [`docs/release/v1.8.7/benchmarks-model-routes.md`](./docs/release/v1.8.7/benchmarks-model-routes.md).

### QA (v1.8.6 in production)
- 0 runtime errors in 7 days on Next 16.4.6, and `seo:check` against production passes 1,193/1,193. Vercel Analytics events are emitted once, with `{ lang, target }` only. Full matrix and the owner's open items: [`docs/release/v1.8.7/qa-report.md`](./docs/release/v1.8.7/qa-report.md).
- Still waiting on the owner: `INDEXNOW_KEY` (`/indexnow-key.txt` returns 404), `firebase-admin` 14 for the transitive `npm audit` warnings, N-1 contrast in Metro and Glass light.

### Tests and checks
- `lint`, `typecheck` and `build` are green, and `npm test` passes 2,006 tests. `seo:check` against a local production build passes 1,033 checks with 0 failures; it now weighs Chinese characters double in description lengths and compares a view's hreflang with its original's.
- With a real Chrome:
  - `i18n-qa`, four languages × 23 pages × 1440/768/375, plus the analyzer with a Chinese prompt: 396 page loads, 0 failures.
  - `engine-qa`, 8 purposes × zh/pt/es/en, with the Chinese prompt run from the other three interfaces: 104/104.
- Report: [`docs/release/v1.8.7/zh-report.md`](./docs/release/v1.8.7/zh-report.md).

---

## v1.8.6 — 2026-11-14

**SEO for the US and Asia.** A traffic analysis (2026-11-14) found that "prompt analyzer" ranks 11–14 in the US (5.3 globally) with no clicks, and that Chinese readers come for the DeepSeek and Kimi guides while Qwen, GLM, MiniMax and Doubao were missing. What changed and what to measure in Search Console after four weeks: [`docs/release/v1.8.6/seo-report.md`](./docs/release/v1.8.6/seo-report.md).

### Added
- **Qwen, GLM, MiniMax and Doubao** as AI families: 10 selectable models and 3 retired aliases in `lib/models.ts`, verified on 2026-11-14 against the Alibaba Cloud Model Studio, Z.ai, MiniMax and Volcengine Ark docs (each entry carries its source URL). Each family has a prompting profile (`qwen-general`, `glm-reasoner`, `minimax-agent`, `doubao-seed`) built only from what those docs say, a `/models/<family>` page in three languages and a `/guides/<family>-prompt-guide` in English and Spanish (Portuguese shows the English text). All of it is in the sitemap, `llms.txt` and `llms-full.txt`.
- **Prompt analyzer copy.**
  - `/en/landing/prompt-analyzer` has a new English title and description, three before → after examples and a six-question FAQ with `FAQPage`. The example scores are the engine's own, test-enforced in every language.
  - `/{lang}/analyzer` explains the six criteria under the tool, with a three-question FAQ (`FAQPage`) and a new English `<title>` and description.
  - Eleven of the most-read guides link to the analyzer, and each model page links to its guide.
- **IndexNow.** Nothing is sent until the owner sets the key.
  - `/indexnow-key.txt` serves the `INDEXNOW_KEY` env var, which is not in the repo.
  - `/api/internal/blog/publish` pings a new AI Daily story's URLs after publishing it.
  - `npm run seo:indexnow` and `.github/workflows/indexnow.yml` submit the sitemap URLs changed in the last two days after each production deploy.

- **Clean measurement** (#46).
  - Vercel Analytics custom events for real product actions: `Prompt Analyzed`, `Prompt Copied`, `Target Changed` and `Template Copied`, each with at most two closed-enum properties (`lang`, `target` or `source`) and never prompt text. Nothing is sent under WebDriver (`lib/analytics/productEvents.ts`).
  - Guide templates have a **Copy** button.
  - `robots.txt` names eight more crawlers, all still allowed: `meta-webindexer`, `meta-externalfetcher`, `ExaSearchBot`, `ElevenlabsCrawler`, `PetalBot`, `Baiduspider`, `YisouSpider` and `Bytespider` (`lib/seo/crawlers.ts`).

### Changed
- `llms-full.txt` is more compact: guides list their FAQ questions (the answers are in each `.md` twin), model pages list their templates by title, and the analyzer landing links its examples instead of inlining them. With the new content included, its fixed part is about 302 KB in Spanish (the test limit is 330 KB; without this change it would have been about 356 KB).
- Lists of supported AIs (home, how it works, best-ai, models, guides, JSON-LD) name the four new families.
- Own telemetry (`/api/telemetry/app`, `/api/telemetry/session`) skips bot and tool User-Agents and is only sent after the first real interaction; page-load events wait in a queue of at most 20 (#46). Expect `dau`, `newSessions` and `mode_opened` in Firestore to drop: bots and visits without interaction no longer count.

### Open (owner)
- Set `INDEXNOW_KEY` in Vercel (Production) and redeploy; steps in the report. Measure in Search Console around 2026-12-12 (table in the report).

### Tests and checks
- `lint`, `typecheck`, `build` green; `npm test` 1,757 tests; `npm run seo:check` against a local production build: 846 passed, 0 failed.

---

## v1.8.5 — 2026-11-13

**The owner's open items from the v1.8.4 QA.** Next.js security update (its own PR, #43, already in production), the Aqua accent passes WCAG AA, two new guides, `resend` updated, the benchmarks JSON-LD fixed after Google's Rich Results Test, and the AI Daily Tech routine created (disabled until the owner finishes its setup). What was done, verified, and left to the owner, step by step: [`docs/release/v1.8.5/report.md`](./docs/release/v1.8.5/report.md).

### Security
- **`next` and `eslint-config-next` 16.1.1 → 16.4.6** (#43): closes the 41 `npm audit` advisories on `next`, 4 of them critical (remote code execution). Checked before installing: published by GitHub Actions as a trusted publisher with SLSA provenance to `vercel/next.js@v16.4.6`, no install scripts. `npm audit signatures` verifies every package. Consequences: `ImageResponse` uses Geist instead of Noto Sans by default, so Open Graph images and the share card change typeface, not layout; first-party JavaScript is about 25 % smaller; `eslint-plugin-react-hooks` 7.1.1 flags four existing effects that restore client state after hydration (marked with a justified disable, behaviour unchanged); `agentRules: false` stops `next dev` from writing an `AGENTS.md` for AI agents; the lockfile's impossible `base64-js@1.5.2` entry is corrected to the `1.5.1` it always installed. Verification: [`docs/release/v1.8.5/next-16.4.6.md`](./docs/release/v1.8.5/next-16.4.6.md).
- **`resend` 6.8.0 → 6.38.0**: drops `svix` and its vulnerable `uuid` (moderate advisory). 6.38.1 was skipped: published hours earlier and only changing its CI publishing. No email was sent; the owner's test send is in the report. `npm audit --omit=dev`: 25 → 18 advisories, all transitive (`firebase-admin` and build tooling).

### Changed
- **Aqua's accent is `#0061cc`** instead of Apple's `#007aff`: white button labels 5.86:1 (was 4.02:1), accent links on the canvas 5.17:1 (was 3.54:1); hover `#0052ad`. New `--accent-ink` / `--info-ink` tokens give the 11 px accent and info badges ≥ 5.36:1. Tints, the focus ring and the selection keep the system blue; Metro and Glass do not change. `a11y-check` no longer carries the Aqua exception and now also measures the analyzer's accent badge and link. Test: `lib/__tests__/a11y.accentContrast.test.ts`. Before/after: `docs/release/v1.8.5/shots/`.

### Added
- **Two guides, from the closed bot PR #41, reviewed before porting**: [AI prompts for customer feedback analysis](https://www.promptea.me/en/guides/ai-prompts-for-customer-feedback) and [AI prompts for proposals and RFP responses](https://www.promptea.me/en/guides/ai-prompts-for-proposals), in English, Spanish and Portuguese, three templates and three FAQ each. Fixed in review: the proposals guide promised "four prompts" with three templates, and its Portuguese title mixed two constructions. They are in the sitemap, `llms.txt`, `llms-full.txt` and the markdown twins; `llms-full.txt` stays under its 400 KB ceiling (Spanish: about 8 KB more of fixed content, AI Daily keeps its current stories).
- **The AI Daily Tech routine** (`trig_016d8RWXCJbYzCYrzKKqfmAc`, daily 12:00 Buenos Aires), **disabled**: before enabling it, the shared cloud environment needs the 85 Tech source hosts it does not reach yet, its instructions need the publish secret (never written by Claude), and one validation run that only sends `dryRun`. [`docs/editorial/tech-daily-routine-status.md`](./docs/editorial/tech-daily-routine-status.md).
- [`docs/i18n/pt-review.md`](./docs/i18n/pt-review.md): the package for a native Portuguese review.

### Fixed
- **Benchmarks JSON-LD rejected by Google**: the Rich Results Test flagged `/en/benchmarks` because the source `Dataset` nested in `isBasedOn` had no `description`. It has one now in every language, and the `seo:check` validator requires a 50–5000 character description on every `Dataset`. `/en/how-it-works`, a guide and an AI Daily story passed (only optional fields reported: `aggregateRating`, which Promptea will not invent, and `image` on guides).

### Open (owner)
- Search Console and Bing Webmaster Tools: `promptea.me` is not a property in either account yet (verification is the owner's); the tabs are left prepared. Native Portuguese review. Contrast of accent text and badges in **Metro** and of badges in **Glass light** (measured for the first time, below 4.5:1; a theme identity decision). Newsletter test send with `resend` 6.38.0.

### Tests and checks
- `lint`, `typecheck`, `build` (no credentials) green; `npm test` 1,707 tests (1,696 at the start).
- `seo:check` local and against production, `a11y-check`, `audit`, `engine-qa`, `qa-local`: results in the report.

## v1.8.4 — 2026-11-13

**Final QA after v1.8.3, with its fixes.** v1.8.3 was released by merging #39 (QA) and #40 (AI Daily Tech); the weekly bot's own v1.8.3 PR (#41) was closed without merging and its routine paused. What was tested, how, the results, what stays open and what could not be verified: [`docs/release/v1.8.4/qa-report.md`](./docs/release/v1.8.4/qa-report.md).

### Fixed
- **Scrollable prompt boxes could not be scrolled from the keyboard** (WCAG 2.1.1, axe `scrollable-region-focusable`). Every `<pre>` capped at `max-h-56` with `overflow-auto` — guide and model templates, the glossary example and, new here, the examples of the six prompt packs (`/{lang}/prompts/*`) — now takes `tabIndex={0}` and `role="group"` and is named by its card's visible title through `aria-labelledby` (no new strings, so the name is in the page's language). Taken from the closed bot PR #41, which had left the packs out. Test: `lib/__tests__/a11y.scrollableTemplates.test.ts`.
- **The Tech index with no stories was offered to search engines.** With no Tech story published yet, `/{lang}/blog/tech` was `index, follow` and listed in `sitemap.xml` and `llms.txt`: an empty listing. It is now `noindex, follow` and left out of both until its first story, and comes back on its own (`withoutEmptySectionIndexes` in `lib/seo/registry.ts`). Its RSS feed and the page itself keep working. Tests: `blog.techEmptyIndex.test.ts` and cases in `seo.tech`, `seo.sitemap`, `seo.llms`.
- **QA tooling: the X feed check failed against production for a reason of its own.** `scripts/release/xfeed-check.mjs` aborts every non-GET request outside localhost, and Elfsight sends a CORS preflight (`OPTIONS`) before each call to its data service, so the widget printed its own error on every production run. Preflights are let through now (they write nothing); with that, the production card shows real posts.
- **`zod` 4.3.5 → 4.6.7** (`npm audit --omit=dev`: the high-severity `zod` advisory is gone; 25 advisories left, see Open).

### Changed
- **Model registry, checked against first-party docs on 2026-11-13** (`lib/models.ts`): **Claude Fable 5.2** (`claude-fable-5-2`, released 2026-11-09) is selectable and Claude Fable 5.1 becomes legacy pointing at it (Anthropic still serves 5.1; Fable 5 now points straight at 5.2). **Gemini 4 Argon** (`gemini-4-argon`) and **Gemini 4 Carbon** (`gemini-4-carbon`), both stable, are selectable; the default Gemini is unchanged. The Gemini 3.1 Pro note no longer says there is no newer Pro. **GPT-6 Astra Pro was not added**: OpenAI's documentation has no page for it (only third-party catalogs list it).
- README: `TELEMETRY_TTL_DAYS` and `NEXT_PUBLIC_FIREBASE_PROJECT_ID` documented.

### Open (owner decisions, see the report)
- `next` 16.1.1 → 16.4.6 (4 critical advisories). 16.4.6 was published on 2026-11-09 and crosses three minors: recommended as its own PR with a preview deploy.
- Aqua primary button contrast (4.02:1).
- The two bot guides from #41 that were not ported (recoverable from `23181558`).

### Tests and checks
- `lint`, `typecheck`, `build` green; `npm test` 1,696 tests (1,678 at the start).
- `seo:check`: local build 793/793; production 1,111/1,111.

## v1.8.3 — 2026-11-11

**AI Daily Tech — one technology story a day, in its own section, with a curated and verified source registry and a public page about how sources are chosen — on top of a full QA pass over v1.8.0–v1.8.2 with its fixes.** Two PRs: QA (#39) and AI Daily Tech (#40). What the QA tested, how, the results and everything that could not be verified: [`docs/release/v1.8.3/qa-report.md`](./docs/release/v1.8.3/qa-report.md). Design of the Tech edition: [`docs/editorial/tech-daily-design.md`](./docs/editorial/tech-daily-design.md).

**To switch it on:** the Tech routine is external and does not exist yet. Until it is created at https://claude.ai/code/routines with the prompt in [`docs/editorial/tech-daily-routine.md`](./docs/editorial/tech-daily-routine.md) (same `BLOG_PUBLISH_SECRET` as the AI Daily routine; no new Vercel variable), `/blog/tech` shows its empty state.

### AI Daily Tech

#### Added
- **A new edition, `tech-daily`** (`lib/domain.ts`): one technology story a day — cloud and hosting platforms, web frameworks and runtimes, developer tools, hardware — always tied to AI or to software development. Its own document per day (`ai-tech_<date>`, idempotency key `ai-tech:<date>`), next to that day's AI stories, so none can overwrite another and a second run on the same day answers `already_published`. Same rules as the AI story: one primary source at least, a second source or a stated justification, same-day event, English and Spanish from the same facts.
- **`/{lang}/blog/tech`**: the Tech section, with its own title, description, canonical, search, filters, pagination and RSS feed (`/{lang}/blog/tech/feed.xml`). Under `/pt` it shows the English stories with the translated notice and canonicalises to `/en/blog/tech` (the v1.8.2 rule); `/pt/blog/tech/feed.xml` redirects to the English feed.
- **Tabs: AI | Tech | Weekly digest**, each a crawlable URL. The first tab was "News".
- **Three categories**: `cloud`, `web-platform`, `hardware` (usable by any edition), with labels in the three languages.
- **Curated source registry** (`lib/blog/sources.ts`): 140 sources in three tiers — 107 primary (official blogs, changelogs, release notes, docs, repositories, arXiv, public bodies), 24 trusted technical press in English and Spanish, 9 discovery-only (never cited) — each with its feed or changelog URL, type, language, topics, the editions it serves and its usage rule. **Every URL was fetched and answered 200 with the expected kind of document on 2026-11-11** (`scripts/editorial/verify-sources.mjs` → `docs/editorial/sources-verification.md`); candidates that could not be verified were left out and are listed in `docs/editorial/sources.md`.
- **`/{lang}/sources`** (es, en, pt): "How we choose and verify sources" — the tiers, what a story needs before it is published, who we read, corrections and what the process does not guarantee. Computed from the registry; with JSON-LD (WebPage, breadcrumb, FAQ), a markdown twin, and entries in the sitemap and `llms.txt`. Linked from the footer, from both indexes and from every article.
- **The routine prompt** (`docs/editorial/tech-daily-routine.md`), ready to paste, with a payload example that a test validates against the schema and against the publish endpoint in `dryRun`. Its signing recipe was run against a local server: 200 `validated`, 401 with a tampered request, 422 for an event dated yesterday.
- **Weekly digest: a "Tech this week" block** with up to three Tech stories, in the email (HTML and text) and on the edition page. Optional: editions stored before v1.8.3 parse, render and re-send byte for byte as before (test-enforced).
- Development fixture: four fictitious Tech stories next to the AI ones (`BLOG_DEV_FIXTURE=1`).
- 88 tests: schema (valid and rejected payloads), ids and idempotency across editions, the same-day guard, the endpoint in `dryRun`, filters, feeds, the home selection, the marquee, the digest with and without Tech, structured data, sitemap / `llms.txt` / markdown twins, the source registry and its verification report.

#### Changed
- **Home, "Latest in AI Daily": mixed, not a second lane.** The lead is always an AI story; the row under it is the newest of both sections with at most one Tech story, labelled "Tech · category"; a "Tech" button appears once there is a Tech story. Reasons in `lib/blog/latest.ts`.
- **The AI index and its feed carry AI stories only** (`/{lang}/blog`, `/{lang}/blog/feed.xml`): same URLs, same content as before, since no Tech story existed. Each index offers only the editions it has in its filter.
- One list (`STORY_EDITIONS`) now answers "is this a same-day story?" for the schema, the freshness guard and the newsletter, instead of `edition === "daily" || edition === "daily-morning"` written three times.
- Article slugs `tech`, `weekly` and `feed` are refused: they are pages of the blog.
- The run log records which edition ran.
- `npm run seo:check` audits `/blog/tech` and `/sources` in the three languages, the `/pt/blog/tech` view and the Tech feed redirect.

#### Not verified
- No real Tech story exists until the routine runs: everything was checked with the development fixture and tests.
- The routine itself (its research, its judgement of what is a Tech story) can only be evaluated on its first runs.

### QA pass over v1.8.0–v1.8.2

#### Fixed
- **The home page and about 25 other pages were rendered on every request.** Pages under `/[lang]` without their own `generateStaticParams` were fully dynamic (`Cache-Control: private, no-store`), so `export const revalidate` did nothing: in production the home took ~1.1 s to first byte and Benchmarks ~1.2 s, against ~0.25 s for a prerendered guide, and each visit to the home ran a database query. The locale list is now declared once at the layout, so every page that reads no request data is prerendered and refreshed in the background (the home every 5 minutes, Benchmarks every hour). AI Daily's filtered index, the article page, the analyzer and `/share` stay dynamic, as before.
- **X feed card: the widget's own error was shown instead of the fallback.** When Elfsight could not read the account it printed "Failed to fetch user data…" (in English, in every language) plus its badge, and the card treated that as a rendered feed. The card now counts posts: anything else ends in the translated fallback with the link to the profile, and the widget stays invisible until it has posts. Seen in production on 2026-11-11.
- **X feed card: third-party code no longer loads during the first render.** On desktop the card is on screen from the start, so ~165 KB of Elfsight code was requested while the page was still hydrating (measured in production: at 4.55 s, with LCP at 4.54 s). It now waits for the load event and an idle moment. Without JavaScript the box said "Loading the feed…" forever; it now shows the link to the profile.
- **Prompt packs on phones** (`/prompts/data` in the three languages, in production): a long unbreakable line inside a template made the page 20–35 px wider than the screen. Fixed in the six packs.
- **A database hiccup could hide an AI Daily markdown twin for five minutes.** A failed lookup answered 404, and the route is cached, so the 404 replaced the good copy for the whole revalidation window. A failed lookup now fails the request (nothing is cached and the previous copy keeps being served); a slug that does not exist is still a plain 404.
- **Errors in the analyzer and in Find the best AI were shown in English.** The interface displayed the server's identifier ("Validation error") or the browser's own message ("Failed to fetch") in every language. It now shows its translated message.
- **The home under `/pt` did not say its headlines were in English.** "Latest in AI Daily" now says so, and the English text (there, in the news strip and on AI Daily cards) is marked with its language for screen readers and translation tools.
- **Analysis engine 2.4.1** — two detectors whose word lists were not equivalent across languages: "five bullet points" now counts as a stated summary length in English (as "cinco viñetas" and "cinco tópicos" already did), and "para clientes recurrentes" names the audience of marketing copy in Spanish (as "returning customers" and "clientes recorrentes" already did). No finding id renamed; the calibration dataset did not move.
- `npm run seo:check` reported a false failure in two production runs out of two: one request out of ~1,100 lost at the network level, on a different healthy URL each time. Transport errors are now retried and reported as a warning; an HTTP status is never retried.
- A hydration warning in development (the header menu's generated id differing between server and client under load): the id is now fixed.

#### Security
- **`/api/analyze` and `/api/analyze-llm` are rate-limited** (30 and 6 requests a minute per client; `lib/rateLimit.ts`). Neither had any throttle, and with a provider key each call can trigger paid LLM requests; `/api/analyze-llm` is not called by any page. The limit is per server instance, like the existing ones for feedback, newsletter and transcription: it stops a loop, not a distributed attack. The analyzer shows a translated message on 429.
- **Baseline security headers on every response**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` that keeps the microphone for voice dictation and turns the rest off; `X-Powered-By` is no longer sent. No Content-Security-Policy yet (it needs a report-only rollout because of the third-party scripts).

#### Changed
- The Glass theme's fonts are no longer preloaded on every page: Aqua and Metro use system fonts and never drew them (153 KB of fonts per visit in production). Glass still loads them, on demand.

#### Added
- Release tooling: `scripts/release/engine-qa.mjs` (the engine through the API for the 8 purposes × pt/es/en: language of the output, cross-interface parity, idempotence), `sweep.mjs` (every sitemap URL of a family at several widths: overflow, clipped text, one `<h1>`, untranslated strings), `xfeed-check.mjs` (when the X widget loads, what it costs, and what the card shows when it is blocked, fails or has no JavaScript). `i18n-qa.mjs` takes `--widths`; `benchmarks-layout.mjs` is read-only against production.
- Tests: Portuguese content guards (Spanish left in a Portuguese string, placeholders lost in a translated template, European-Portuguese vocabulary), detector parity across languages, the rate limiter and the routes that use it, the security headers.

#### Known limitations / follow-ups
- `npm audit --omit=dev` still reports 26 advisories (4 critical), the same set as v1.8.1; the direct ones are `next` 16.1.1 (fixed in 16.4.6) and `zod`. Not upgraded here: it is a framework upgrade across three minors and deserves its own PR and preview deploy.
- The Portuguese text has still not been read by a native speaker.
- A hydration warning still appears in development about once in a hundred page loads, only when many pages are loaded in parallel; it did not appear in any load of a production build.

---

## v1.8.2 — 2026-11-11

**Brazilian Portuguese (`/pt`, pt-BR) as a third language: selectable in the header, with a translated interface, translated product pages and an analysis engine that answers in Portuguese.** Where content does not exist in Portuguese, the page says so and points at the original instead of passing English off as a translation.

### Added
- **`/pt`**: every route exists under `/pt`. The language switch in the header is now ES | EN | PT (plain links, each named in its own language for screen readers).
- **One list of locales**: `lib/domain.ts` `LANGS = es, en, pt`. The proxy, the dictionaries, `generateStaticParams`, the `.md` rewrites, the sitemap, hreflang, `og:locale`, `<html lang>`, JSON-LD `inLanguage`, validators and telemetry derive from it; a test fails if the union is spelled out by hand again.
- **Language negotiation**: `pt`, `pt-BR` and `pt-PT` in `Accept-Language` land on `/pt`. The fallback for unsupported languages is still `/en`.
- **hreflang**: `es`, `en`, `pt-BR` + `pt`, and the same `x-default` as before. `<html lang="pt-BR">`, `og:locale` `pt_BR`.
- **Translated**: the dictionary (`pt.json`), header, footer, modals, the home page, the analyzer, Find the best AI, benchmarks (charts, calculator, tables), the library, share cards, privacy, how it works, about, methodology, the glossary (20 terms), the 7 model pages with the model registry notes, the 8 landings, the 58 guides, the 6 prompt packs, the prompt of the day, `llms.txt` / `llms-full.txt` and the markdown twins. Dates and numbers use `Intl` with `pt-BR`.
- **Analysis engine 2.4.0 in Portuguese**: findings, recommendations, score explanation, strengths, follow-up questions, model notes, the optimized prompt (headings and guidance lines) and the JSON format come back in Portuguese. `lib/engine/pt.ts` holds the Portuguese vocabulary of the detectors and is consulted only when the prompt reads as Portuguese, so a prompt written in Portuguese gets the same task type, strategy, findings and score (±3) from `/es`, `/en` and `/pt`. 24 Portuguese calibration cases; Find the best AI and the refiner's model rules are translated too.
- **Language detection for three languages** (`lib/refine/language.ts`), with Spanish/English results unchanged.
- `docs/i18n/pt-glossary.md`: the terminology used across the Portuguese text.
- `npm run seo:check` covers `/pt`: sitemap alternates, hreflang reciprocity across the three languages, `llms.txt`, markdown twins, `<html lang>`, the language entry and the `/pt` views described below.

### Changed
- **AI Daily, the weekly digest and the headlines under `/pt`** are shown in English (the content is written in Spanish and English) with a visible, translated notice and a link to each edition. Those pages are views of the original: canonical → `/en/…`, hreflang for `es`/`en` only, `og:locale` of the content, no entry in the sitemap, and `/pt/blog/feed.xml` redirects to the English feed. The publishing contract (`lib/blog/types.ts`) is unchanged.
- **Guides under `/pt`**: all 58 guides are translated (title, description, sections, templates and FAQ), so each one is a Portuguese page in the sitemap, `llms.txt`, `llms-full.txt` and the markdown twins. Template prompts keep their placeholders in brackets, JSON keys and enum values, XML-style tags and technical identifiers. A guide added later without Portuguese text is still read in English under `/pt`, with a notice and canonical → `/en`, until its text is written (`guideLang()` in `lib/seo/content/guides.ts`). The explanatory part of the Portuguese `llms-full.txt` is ~320 KB, under the 360 KB the test allows.
- **Newsletter form under `/pt`**: it offers the two editions that exist (English preselected, Spanish) and says the newsletter has no Portuguese edition. The subscriber's `lang` is still the edition (`es`/`en`); the interface language is stored next to it as an optional `uiLang`, so a Portuguese edition can be offered to those subscribers later. The unsubscribe page is shown in the language the person subscribed from.
- **Image prompts requested in Portuguese** are composed in English around the user's own words, which are kept verbatim (`meta.optimizedPromptLang = "en"`, with a notice in the results). The rest of that analysis is in Portuguese.
- **Version history before v1.8.0** is shown in English under `/pt`, with a notice.
- The product tour video under `/pt/how-it-works` is the English recording.

### Fixed
- **Benchmarks from a stored snapshot in a new language.** The "last valid snapshot" kept in the database carried a copy of each benchmark's texts in the languages that existed when it was saved. On a deployment with the database but without the upstream key, `/md/pt/benchmarks` read an undefined text and the build failed. Stored snapshots now take their texts from the catalog again when they are read (`rehydrateSnapshot()`); numbers, rows and dates are untouched.

### Notes
- `/es` and `/en` keep their URLs, canonicals and behaviour; they gain the Portuguese alternate on pages that exist in Portuguese. The 80 Spanish/English calibration cases of the engine did not move.
- The Portuguese text was written by AI and has not been reviewed by a native speaker.

---

## v1.8.1 — 2026-11-10

**Fixes for the visual defects of v1.8.0 that reached production, a home page rebuilt so that it explains itself in five seconds, a "How Promptea works" page that keeps the SEO content the home used to carry, one header for every page, a first-visit newsletter card, and a full QA pass.** Evidence, measurements and everything that could not be verified: [`docs/release/v1.8.1/qa-report.md`](./docs/release/v1.8.1/qa-report.md); before/after screenshots next to it.

### Fixed
- **Benchmarks — "Ranking by benchmark" no longer overlaps.** The benchmark cards sat in a fixed 19rem side column, but a long leader name could not shrink, so the card grew to 340 px and slid under the chart panel, leaving a tall empty column. The picker is now a grid of equal, shrinkable tracks above the chart; verified with a real Chrome at 1920, 1440, 1024, 768 and 375 px with 1, 2 and 14 benchmarks per category (`scripts/release/benchmarks-layout.mjs`, 30 checks).
- **Benchmarks on phones**: bar lists no longer push the page wider than the screen with long model names (the values were cut off), and a category with many benchmarks (Design has 14) is one swipeable row instead of a 1,100 px stack.
- **The analyzer with browser storage blocked**: `getSessionId()` let a `SecurityError` escape, so the page errored on load and no analysis could be sent. It now falls back to an in-memory id.
- **The newsletter prompt never appeared on short pages**: it hid whenever any part of the footer was on screen. It now measures real overlap with the footer's controls.
- "Latest in AI Daily": the top story no longer stretches into a half-empty card, and weekly editions are labelled "Week ahead" / "Week in review" instead of "Other" / "Digest".
- Weekly edition `<title>` tags of 129–132 characters are clamped at a word boundary (social cards keep the full headline).
- 27 buttons with no variant (bold text without a border) are now ghost buttons.
- The footer and every other surface report the right version (they still said 1.7.3).

### Changed
- **Home page, rebuilt** (≈6,300 px → ≈1,900 px on desktop): logo and tagline; "Analyze a prompt" and "Find the best AI" as two quiet links with a one-line description, plus a "How this works" button; the prompt box, now saying what you get back (a 0–100 score on six criteria, what to fix, a prompt optimized for the AI you pick; free, no account); "Latest in AI Daily" with a filled primary button and a ghost secondary; a compact Benchmarks teaser; and, in a sticky side column on desktop, the X feed card and the newsletter sign-up (stacked after the content on phones). Removed: the big "Tools" cards and the loose resource links. The news marquee (AI Daily headlines of the last 72 hours) stays, as one slim strip under the header.
- **One header for every page**, the home included: navigation centred next to the language and theme switches, with the nine destinations (the five resources that used to be loose links on the home among them). Below 1024 px it collapses into an accessible menu (Enter/Space opens, Esc closes and returns focus). Labels moved from the component to the dictionaries.
- **The prompt pasted on the home no longer travels in the URL**: it is handed to the analyzer through `sessionStorage` (the existing matcher hand-off), which also lifts the 1,500-character cap to the analyzer's 6,000. The URL is only the fallback when storage is blocked or JavaScript is off.
- **Ambient background, clearly perceptible**: each wash follows a closed path of ~13–16 % of the viewport in 22–38 s with a gentle change of scale and opacity (v1.8.0 measured 63 px in 4 s; now 96–174 px depending on where in the cycle the 4 s fall). Still only `transform`/`opacity` on five layers: 79 fps, no layouts, no long tasks, CLS 0. Metro stays flat; reduced motion stays static.
- **Benchmarks page weight**: the dashboard tables travel as compact tuples instead of full objects. On production data (23 tables, 1,296 rows) the payload goes from 413 KB to 107 KB, about 46 % off the HTML document. Nothing displayed is rounded or dropped.
- `llms-full.txt` has a documented 400 KB ceiling (≈100–110 k tokens: one fetch into a 200 k-token context) that the generator enforces; `seo:check` fails above it instead of warning at 350 KB.
- **The X feed is now an Elfsight "Twitter Feed" widget.** X's own embedded timeline stopped rendering (it created an empty frame, in production too), so the card only showed its fallback. The widget (`NEXT_PUBLIC_ELFSIGHT_X_WIDGET_ID`, Promptea's by default) loads when the card is about to come on screen, into a fixed-height box that scrolls inside (no layout shift), with a link to the profile if nothing renders. Its look is matched to the three themes from `app/globals.css` with Promptea's own tokens. The card is compact and also appears in the AI Daily side column. The privacy page describes it.

### Added
- **`/{lang}/how-it-works`**: what Promptea is, how a prompt is scored (clarity, context, constraints, output format, verifiability, safety), how to use the analyzer, supported AIs and prompt types, the FAQ and the product tour video. Crawlable server-rendered HTML with `HowTo` + `FAQPage` JSON-LD built from the visible text, canonical/hreflang, sitemap entry, `llms.txt` / `llms-full.txt` and a markdown twin. The home keeps its title, description and `<h1>`; its JSON-LD is now only `WebPage`.
- **A provider-share donut** next to the ranking bars: how the top-N of the selected benchmark splits by provider (a count of the models in the chart, not market share). Plain SVG with an equivalent table, a text description, and the source and date.
- **First-visit newsletter card**: with nothing remembered in the browser, the card appears already open after 5 s, bottom-right. It is not a modal (no backdrop, never takes focus; Esc or Close collapses it to the pill). Later visits get only the pill; subscribing removes both for good; closing the pill hides it for 7 days. Still one controller: never together with the AI Daily modal, and not while an in-page sign-up form is on screen. Phones get a compact one-row version, and nothing opens by itself on the phone analyzer.
- Release tooling (`scripts/release/`): `benchmarks-layout`, `ambient-check`, `a11y-check`, `qa-local`, `perf`, `capture`, `overflow`, and an `audit` matrix extended to 23 pages × 5 widths × 4 theme/scheme combinations.
- Development-only fixtures for AI Daily (`BLOG_DEV_FIXTURE=1`) alongside the existing benchmarks one, so pages can be reviewed locally without credentials. Unreachable in production builds.

### Known limitations / follow-ups
- The X feed depends on Elfsight: the free plan shows Elfsight's own badge under the posts and has a monthly view limit; when it is reached the card falls back to the link to the profile.
- The product tour video is still the v1.7.0 recording (it shows the old hub). The recorder is updated for the new home; re-recording needs production credentials.
- `npm audit` reports 26 advisories in dependencies, all present before this release (Next 16.1.1 and `firebase-admin` 13 among them). An in-range `npm audit fix` was tried and reverted: it left the install without a native CSS binary. Recommended as its own PR.
- Aqua's primary button label measures 4.02:1 against the theme's blue (AA asks for 4.5:1). Left as is: it is the theme's approved accent.
- 27 guide titles are 91–120 characters long.
- Not verified: the LLM refiner and judge in production, a real newsletter sign-up, Google's Rich Results Test, Search Console, Bing, a real screen reader, Lighthouse.

### Validated
- `npm run lint`, `npm run typecheck`, `npm test` (1,377 tests; 75 new), `npm run build`, and `npm run seo:check` on a local production build (549 checks, 0 failures).
- 460 page loads with a real Chrome without a console error, horizontal overflow, layout shift or duplicated `<h1>`/canonical; 77 accessibility checks (keyboard, focus, names, contrast); 57 local QA checks (the engine on the 8 purposes in both languages, share card with hostile parameters, no JavaScript, blocked storage).

---

## v1.8.0 — 2026-11-09

**Three parallel workstreams — SEO/GEO (#36), prompt engine 2.3.0 (#34) and UI, brand and growth (#35) — shipped to production together. The app kept reporting 1.7.3 until v1.8.1 bumped the version.**

### SEO and GEO

**Make Promptea easy to find, read and cite for search engines and AI assistants (ChatGPT, Claude, Perplexity, Gemini), and prove it works.** Verified on a production build (`npm run build && npm start`) with `npm run seo:check`: 545 checks, 0 failures. Pending for the owner (cannot be done from the repo): Google's Rich Results Test / Schema Markup Validator, Search Console and Bing Webmaster Tools, the training-bot policy, and `NEXT_PUBLIC_X_HANDLE`.

#### Added
- **robots.txt** with one explicit rule per AI crawler (policy constants in `lib/seo/crawlers.ts`, default: allow all; each rule repeats the shared `Disallow` because a crawler with its own group ignores `*`).
- **/llms.txt, /llms-full.txt** (+ `/{es,en}/llms*.txt`) and **markdown twins** (`<page URL>.md`) for guides, glossary, models, landing, about, methodology, benchmarks (also an honest "not available" twin when there is no snapshot) and AI Daily articles. `llms-full.txt` is ~285 KB (en) / ~315 KB (es): guides list their templates by title and link the twin for the prompts, and AI Daily is capped at 7 stories / 60 KB, newest first.
- **/{lang}/about** and **/{lang}/methodology** pages, and a crawlable answer-first block (summary, scoring, how-to, supported AIs, FAQ) on the home.
- Connected **JSON-LD graph** with stable @ids (Organization, WebSite, SoftwareApplication, WebPage, CollectionPage, FAQPage, HowTo, DefinedTerm, Article, NewsArticle, Blog, Dataset, BreadcrumbList) on **every** page type, including the tools, hubs, landings, legal pages, the weekly digest archive and each weekly edition.
- `lib/seo/metadata.ts`: canonical, hreflang with `x-default`, OG/Twitter (with the default card image) on every page.
- **`npm run seo:check`** (`scripts/seo-check.mjs`, `BASE_URL` configurable, `--quick`): audits a running server like a crawler — robots, sitemap (200, no redirects, no duplicates, real lastmod, reciprocal es/en/x-default), llms files and every link in them, markdown twins, every page's head tags and JSON-LD, and the proxy's language entry. Exit code 1 on any failure. The JSON-LD validator (`scripts/seo/ld.mjs`) checks @id resolution, conflicting duplicates, real dates and that FAQ/HowTo/DefinedTerm/Article/Breadcrumb/Dataset claims are visible on the page.
- **Content depth**: glossary 12 → 20 terms, all rewritten (definition, why it matters, how to apply, usual mistake, 2 FAQs, related guides/terms): new chain-of-thought, prompt chaining, structured output, tokens, top-p, RAG, negative prompting and context engineering. Six thin guides (prompt checklist, JSON output, code prompts, marketing without hype, chain-of-thought, summarization) gained before → after examples, steps, a template and FAQs. New **/models/perplexity** page grounded in the registry's Agent API presets. Each landing got a how-it-works paragraph.
- `docs/seo-proposals.md`: design, risks and order for a public analysis API (rate limit, optional keys, OpenAPI) and IndexNow. **Not implemented** (`/api/analyze` has no rate limit and can trigger paid LLM calls).
- ~300 new unit tests, 1302 in total (llms, markdown, routes, crawlers, dates, sitemap, JSON-LD and its validator, content minimums, proxy fallback).

#### Changed
- sitemap `lastModified` uses real content dates instead of `now`; includes new routes and alternates; revalidates every 30 min. The Firestore listings behind sitemap, llms and the markdown routes now share a short per-instance memo that degrades to empty.
- **`hreflang="x-default"` and the proxy now agree on `/en`**: the proxy used to send an unsupported or missing `Accept-Language` (most crawlers send none) to `/es`; it now uses `DEFAULT_LOCALE` from `lib/seo/site.ts`. Visitors whose browser asks for Spanish or English are unaffected.
- The home HowTo now comes from the same steps list the page shows; `/blog` emits one connected graph (CollectionPage + Blog + breadcrumb) and `NewsArticle` references the graph's publisher/editorial nodes instead of repeating them.

#### Fixed
- The layout no longer sets a canonical (pages without their own inherited the home page's).
- Pages with their own Open Graph lost the default card: no `og:image`/`twitter:image` on guides, models, glossary, landings, about… (they now state `/{lang}/opengraph-image`).
- `/benchmarks.md` was linked from llms.txt but returned 404 without a benchmarks snapshot.
- Weekly edition `datePublished` used the later of published/sent; `isIsoDay` accepted `2026-02-30`.
- A `*` or malformed `Accept-Language` made the proxy throw (HTTP 500).
- Glossary meta descriptions under 50 characters and over-long guide titles/descriptions.

### Prompt engine (engine 2.3.0)

**Audit + fixes of how every prompt type is analyzed and optimized, a before → after score, a calibrated dataset for all purposes, provider failover for the refiner (with an optional Claude model), and an optional LLM second opinion.** Full write-up with real runs: `docs/engine-audit.md`.

#### Added
- **`docs/engine-audit.md`** — how each purpose and each of the 15 router strategies is analyzed and optimized today, 48 real runs (ES/EN), contract-invariant status, 16 reproducible bugs, honest limitations and a value/risk ranking.
- **Before → after score** — new payload fields `meta.optimizedScore` (0–100) and `meta.optimizedBreakdown` (same shape as `meta.scoreBreakdown`): the same rubric applied to the final optimized prompt (deterministic or LLM). Scaffold boilerplate and Promptea's guidance sentence are never credited; an unchanged prompt keeps its score. `/api/analyze` re-scores the LLM rewrite when it replaces the deterministic one and adds `score_regression` to `meta.refinement.quality.warnings` when the rewrite scores far lower (diagnostic only). `ScoreCard` shows a discreet "optimized: N (+d)" badge (ES/EN strings).
- **Refiner provider chain** (`lib/llm/providers.ts`) — Groq → Anthropic failover on timeout/429/5xx/529/auth/empty responses, configurable order (`REFINER_PROVIDERS`), optional Claude Haiku 5.5 (`ANTHROPIC_API_KEY`, `ANTHROPIC_REFINER_MODEL`) through the official SDK with the static system prompt prompt-cached and JSON-schema output. Groq receives exactly the same prompt as before. No keys → deterministic, `fallbackReason: "disabled"`, as before.
- **Optional LLM judge** (`PROMPT_JUDGE_ENABLED=1`, low confidence only) — `meta.judge` with the judge's score, a blend bounded to ±10 around the heuristic score, and a localized rationale. `score` itself never changes.
- **Calibrated dataset** — 48 new cases (8 purposes × ES/EN × good/bad/ambiguous) with exact task type, strategy, findings and ±6 score ranges; the calibration test now enforces findings and optimized-prompt checks (previously ignored), runs each case under its purpose and requires good > ambiguous > bad.

#### Fixed
- Prompt-injection sentences were repeated in the optimized prompt (contract G was documented but not implemented); they are now removed from the build, and the refiner's quality gate rejects rewrites that carry them.
- User-written `Constraints:` / `Output format:` lines were dropped from the optimized prompt when the prompt had no `TASK:` block.
- `missing_goal` fired on plain imperative requests ("Write…", "Dame…", "Escribí…"): the linter and the scorer now share one goal detector with Unicode-aware word boundaries.
- `missing_output_format` fired on implicit specs ("3 headlines, max 30 characters", "5 practice questions", "max 120 words"), on image prompts and on coding specs that ask for tests.
- Routing: a bug report mentioning JSON no longer becomes `data_schema`; a debug report with `npm run` + code is `debugging_review` unless it names a repo/branch/PR; a detected planning task now reaches `planning_execution`.
- Classification: "traducime"/"traduci", "manejo de errores" in implementation specs, roadmap vs. research ties, and single-keyword marketing/support guesses under the `text` purpose.
- Image prompts: no text-task findings, "no X / sin X" count as constraints, no duplicated exclusions in the composed prompt.
- Data: typed field lists count as a schema and labeled data blocks (`Invoice:\n…`) as input; translation: "professional/friendly" is a register and quoted text is source text.
- Rubric calibration: coding specs credit pinned stack, tests and expected status codes; translation/summarization constraints no longer flatten to the same 55.

#### Changed
- `ENGINE_VERSION` 2.2.0 → **2.3.0** (minor: no finding IDs renamed). `docs/engine-contract.md` documents the new meta fields, the injection rule as implemented, the image-prompt exception to the ±10 stability rule, and the judge.
- New dependency: `@anthropic-ai/sdk` (server-only).

#### Known limitations / follow-ups
- The quality of the LLM paths (Groq, Claude, judge) was not measured: there were no API keys in this work; everything is tested with injected `fetch` mocks. A real eval of refiner and judge is the top follow-up.
- Proposed, not done: a dedicated image rubric, Spanish gender agreement in the image composer, a stricter target-language detector for translation, and integrating or retiring the orphan `/api/analyze-llm` endpoint.


### UI, brand and growth

#### Phase 1 — visual bugs and brand
- **Fixed — feedback modal showing the page through it.** Two causes, both fixed. (1) `AppFeedbackButton` put `role="dialog"` on the `.surface` element itself and the Glass rule only matched a `.surface` *inside* a dialog, so the panel kept a translucent fill (Aqua had the same, milder, problem): one shared rule now covers both shapes (`:is([role=dialog],[role=alertdialog],[role=menu],[role=listbox]).surface` and the descendant form) through a per-theme `--overlay-fill` token. (2) Rendered in place — inside the page `<footer>` — Chrome kept painting page content over the dialog panel *even with an opaque fill* (verified: a solid white panel still ghosted; moving the node to the end of `<body>` removed it), so every modal/sheet (feedback, format explainer, how-it-works, newsletter sheet and modal) now renders through `components/Portal.tsx`. All dialogs/menus audited; toasts now use semantic tokens over an opaque fill (the old `*-200` text was unreadable on light themes). Anti-regression: `lib/__tests__/overlay.surfaces.test.ts` (shared rule, token in every theme, every `aria-modal` dialog uses `<Portal>`) and `scripts/release/audit.mjs` (opens the modal in every theme/scheme/viewport, checks its real fill and that it is mounted under `<body>`).
- **Animated background.** The static wash is now five separate blobs that drift 34–59 s (transform + opacity only, `will-change` limited to those five layers, paint-contained, two blobs dropped under 640 px). Aqua and Glass (light/dark); Metro stays flat; `prefers-reduced-motion` freezes them in the previous static composition. `background-attachment: fixed` is gone.
- **Mascot with hover.** The lock-up is rebuilt from separate assets (`promptea-wordmark.webp`, `-dark.webp`, `promptea-mascot.webp`, derived from the source PNG by `scripts/brand/build-brand-assets.mjs`); the mascot hops (CSS squash & stretch) on hover and on tap, never under reduced motion; fixed aspect ratio, no layout shift. The accessible name stays "Promptea".
- **Favicon = mascot.** `app/favicon.ico` (16/32/48), `app/icon.png`, `app/apple-icon.png`, `app/manifest.ts` (+ maskable icon), default `opengraph-image`/`twitter-image` with the mascot (per locale). Old `app/favicon (4).ico` and `public/favicon.ico` removed; the `icons` metadata entry replaced by the file conventions.
- **Footer:** the hover-only "Follow us on X" tooltip no longer widens the page on phones (it caused ~10–13 px of horizontal overflow on every page).
- **Showcase caption** no longer names a version (the video still shows "v1.7.0" in its burned-in captions: re-record in the release step).

#### Phase 2 — homepage, benchmarks with charts, X feed
- **Homepage.** New reading order: controls → news marquee → logo → **paste-a-prompt box** (GET form to `/{lang}/analyzer?prompt=…`, works without JS, first 1500 characters, page stays static/ISR) → **"Latest in AI Daily"** (3–4 newest stories with title, deck, category, reading time, direct link; same Firestore query as the marquee, degrades to the plain AI Daily card) → tools (Analyze, Best AI) + secondary links → **Benchmarks teaser** (top 5 of the Intelligence Index with source/date; plain card when there is no snapshot) → **X feed** → newsletter form → showcase video. A marked slot at the end of `<main>` is reserved for the SEO/GEO text component.
- **Benchmarks rebuilt around charts** (own SVG/CSS, no dependency): category pills + a one-row-per-benchmark leader list → **top-N horizontal bars** (provider colour + text, ± stddev whisker, honest axis: Elo says it does not start at 0) → full table collapsed in a `<details>` (all rows stay in the HTML). **Price vs. score scatter** (log price axis, cost/performance frontier line, tooltip, ←/→ keyboard, aria-live status, models without a price counted and left out, never plotted at 0). **Frontier models as a models × benchmarks matrix** instead of a dozen cards. "What each benchmark measures" is collapsible; sticky in-page navigation. Every chart is `role="img"` with a textual description, source and date; policy unchanged (snapshot → last valid → empty state, nothing invented). Pure chart maths in `lib/benchmarks/chart.ts` (tested).
- **X feed** (`components/home/XFeed.tsx`): official timeline embed behind a click-to-load facade — nothing from X is requested until the visitor asks; the box reserves its final height (no layout shift); light/dark follows the theme; blocked/failed/timeout → link to the profile + "Follow us". Handle from the new `NEXT_PUBLIC_X_HANDLE` (or derived from `NEXT_PUBLIC_X_URL`; `lib/social.ts`, tested); no handle → section hidden. `/{lang}/privacy` now declares the third-party embed and the browser storage.
- Local-only: `BENCHMARKS_DEV_FIXTURE=1` (development builds only) renders a clearly fictitious dataset so the charts can be reviewed without an OpenRouter key.

#### Phase 3 — newsletter growth
- **Pill** (`components/newsletter/NewsletterNudges.tsx`): a `position: fixed` pill bottom-right (safe-area aware) that appears **5 s** after entering any public page except AI Daily and opens a mini form in place (`SubscribeForm` → `/api/newsletter/subscribe`). On phones, on the analyzer / Best AI pages it collapses to an icon (accessible name intact) and hides while a text field is focused, so it never covers the text box or the results.
- **AI Daily modal**: once per session and once a week — desktop exit intent (mouse leaves through the top, after ≥ 8 s), touch devices after scrolling 60 % or ~25 s of reading and only once the page has been still for ~1 s. Accessible dialog (focus trap, Esc, backdrop, focus returned), never opens over typing or another dialog.
- **One controller, no stacking.** Pure rules in `lib/newsletter/prompts.ts` (tested), shared state in `lib/newsletter/promptStore.ts` (localStorage with try/catch; session flag for the modal): nothing before 5 s; subscribed from *any* form → never again, on any surface; closing the pill or the dock bar is remembered 7 days (the dock used to remember one session); the modal never coexists with the pill or the dock bar; all steps aside for the footer, soft keyboard and other dialogs. Reduced motion: fade only. Fixed + out of flow: no layout shift. `NewsletterDock` now reads the same store.
- **Telemetry** (`lib/telemetry/appEvents.client.ts` + `/api/telemetry/app` whitelist): `newsletter_prompt_{impression,open,dismissed,subscribed}` with an enum `surface` (`pill|modal|dock|inline`) — no email, no PII.
- The pill and the modal mount from `app/[lang]/layout.tsx` (one line).

#### Phase 4 — new features
- **Local-first prompt library** (`/{lang}/library`, `lib/library/*`, `components/library/*`): every completed analysis is saved in the visitor's own `localStorage` (original + optimized prompt, score, `meta.optimizedScore` / `meta.optimizedBreakdown` when the engine returns them — never computed client-side), with search (accent-insensitive), favourites (never pruned), copy, delete one / delete all (two-step, inline), "analyze again", auto-save toggle and an explicit privacy notice. No accounts, no sync, no server; not indexed. Linked from the results panel, the footer and the home. Limits: 60 entries, 12 000 characters per prompt; blocked storage degrades to an empty library.
- **Shareable result card** (`/{lang}/share?s=…&o=…&b=…`, `/api/share/card`): `next/og` image with the score (before → after when available) and the six-criteria breakdown. The URL carries numbers and enums only (`lib/share/card.ts`, strict decoding, tested) — the prompt text never enters the URL, the image or the page. "Share result" in the results panel and the library uses the native share sheet or copies the link, plus a button that opens X's composer. `noindex`.
- **Cost calculator** in Benchmarks (`components/benchmarks/CostCalculator.tsx`): input/output tokens and number of requests (+ presets) → cost per model of the selected benchmark, ranked by value (US$ per score point), cost or score; models without both prices are counted and left out, never priced at 0; hover-linked to the scatter; links to Best AI and the model guides.
- Strings (ES/EN) in `dictionaries/*.json` (`library`, `share`, `results.*`, `hub.secondary.library`); `privacy` page describes the local storage.

---

## v1.7.3 — 2026-11-05

**Two new evergreen guides (competitor analysis, SOPs) and template buttons on model pages that screen readers can tell apart.** The new guides cover two recurring business AI workflows where models are prone to filling gaps with plausible inventions: comparing competitors from public sources, and turning how a team actually works into written procedures. The product fix extends last week's accessible-name change from guide pages to the per-model pages (`/{lang}/models/<model>`); the visible label is unchanged.

### Added
- **New guide: AI prompts for competitor analysis** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-competitor-analysis`) — where AI helps (reading and structuring public material, spotting patterns in reviews) and where it doesn't (no sources means answers from training data; strategy stays a human decision), how to keep every claim traceable (one delimited block per source with URL and date, a source id after every fact, "not in sources" instead of gaps filled from memory, public information only), and how to build a fair comparison (criteria chosen first, same criteria and source type for every product including yours, facts vs. judgments, "not found" instead of "no"). Three templates: a competitor profile from pasted sources, a feature comparison table as JSON, and positioning options that quote the comparison rows they rely on. No market figures or product claims are quoted.
- **New guide: AI prompts for SOPs** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-sops`) — what a usable standard operating procedure contains (scope, prerequisites, one action per step, a "done when" check, what to do when something fails), why to start from a real walkthrough and list decision points before writing, `[missing: …]` markers instead of plausible-sounding steps, and how to test an SOP before publishing it. Three templates: draft an SOP from a walkthrough transcript, a "new hire" gap test, and an SOP-to-checklist conversion.

### Changed
- **Distinct accessible names for model-page template buttons** (`app/[lang]/models/[slug]/page.tsx`) — each model page has several "Open in Promptea" links with identical text (flagged as a follow-up in v1.7.2). Each link now has `aria-label="Open in Promptea: <template title>"` (Spanish: "Abrir en Promptea: …"), starting with the visible text so voice control still matches it. The page's local link builder is replaced by the shared `buildPrefillHref`, which builds the same `/{lang}/analyzer` link with the same `prompt`, `purpose` and `target` parameters (only their order in the query string changes).
- Version bumped to `v1.7.3` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Known limitations / follow-ups
- The prompt-library pages (`/{lang}/prompts/*`) still use identical "Open in Promptea" labels; left for a follow-up to keep this change small. The glossary page has a single such link per page, so it is unaffected.
- **Registry gaps seen in the benchmarks frontier list (unchanged, not edited this week):** `google/gemini-4-argon`, `x-ai/grok-4.6` and `openai/gpt-6-astra-pro`, as reported in v1.7.1/v1.7.2. Each still needs a check against the provider's first-party docs before any registry change.

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean
- `npm test` — all suites pass, including version-sync checks and the guide-content suite (which now covers the two new guides)
- `npm run build` — succeeds without Firebase/Resend/OpenRouter env vars; the new guide pages prerender

---

## v1.7.2 — 2026-10-29

**Two new evergreen guides (testing one prompt across models, AI status reports), two guide FAQs that still said "GPT-4 class" brought up to date, and template buttons on guide pages that screen readers can tell apart.** The new guides cover a question Promptea's per-model optimization raises constantly — how to compare ChatGPT, Claude, Gemini, Grok and DeepSeek on your own task without trusting impressions — and a recurring business workflow: turning notes and tickets into status reports without invented progress. The product fix gives every "Open in Promptea" button on a guide page an accessible name that includes its template title; the visible label is unchanged.

### Added
- **New guide: how to test one prompt across models** (`lib/seo/content/guides.ts`, slug `test-prompt-across-models`) — why public rankings only shortlist candidates, how to set up a fair test (criteria written first, 5–10 real inputs including hard ones, identical requirements, fresh chats), how to grade (pass/fail per criterion, blind review, repeated runs, failure types, "every model fails" means fix the prompt), and how to adapt structure per model without changing the test. Three templates: turn a task into test cases, grade one answer against a rubric (JSON), and a blind side-by-side review. The FAQ links the method to the Benchmarks page as a shortlisting step. No benchmark figures or model rankings are quoted.
- **New guide: AI prompts for status reports** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-status-reports`) — what a status report has to answer (status vs. plan, finished work, risks with owners, explicit asks, next steps), what to give the model, and mistakes to watch for (invented progress, optimistic tone, dropped risks, length, sensitive data). Three templates: a weekly update from raw notes that lists every risk it found first, an executive summary with decisions and deadlines, and a pre-send check of a draft against its source.
- `lib/__tests__/seo.guides.test.ts` — every guide has a unique URL-safe slug, both languages filled in for titles, sections, templates and FAQ, the same number of bullets per section in each language, a valid purpose/target per template, and template links that open `/{lang}/analyzer` with the prompt, purpose and target prefilled.

### Changed
- **Guide FAQs refreshed** (`lib/seo/content/guides.ts`) — "Which model is best for translation tasks?" (`translation-prompts`) and "Which model is best for structured output?" (`structured-output-prompting`) still recommended "GPT-4 class" models. They now name current selectable models from `lib/models.ts` (GPT-6 Astra, Claude Opus 5.5 / Sonnet 5.5, Gemini 3.8 Flash) and, for structured output, state which providers' selectable models have a native structured-output mode per the registry's `capabilities` (Perplexity's Agent API presets do not). The unsupported "near-zero format failures" claim is gone. Slugs unchanged.
- **Distinct accessible names for guide template buttons** (`app/[lang]/guides/[slug]/page.tsx`) — each guide page has two to three "Open in Promptea" links with identical text, which screen-reader link lists announced as indistinguishable. Each link now has `aria-label="Open in Promptea: <template title>"` (Spanish: "Abrir en Promptea: …"), starting with the visible text so voice control still matches it. The page's local link builder is replaced by the shared `buildPrefillHref`, which builds the same `/{lang}/analyzer` link with the same `prompt`, `purpose` and `target` parameters (only their order in the query string changes).
- Version bumped to `v1.7.2` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Known limitations / follow-ups
- The same identical-label pattern exists on the model, glossary and prompt-library pages ("Open in Promptea"); left for a follow-up to keep this change small.
- **Registry gaps seen in the benchmarks frontier list (not changed this week):** `google/gemini-4-argon` (already flagged in v1.7.1), `x-ai/grok-4.6` (the registry knows Grok 4.5 and 4.7 but not 4.6) and `openai/gpt-6-astra-pro`. Each needs a check against the provider's first-party docs before any registry change.

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean
- `npm test` — all suites pass, including version-sync checks and the new guide-content suite
- `npm run build` — succeeds without Firebase/Resend/OpenRouter env vars; the new guide pages prerender

---

## v1.7.1 — 2026-10-22

**Two new evergreen guides (prompt length, presentations), the multimodal guide's model list brought up to date, and absolute URLs in guide breadcrumbs.** The new guides answer two long-tail questions that come up constantly: how long a prompt should be, and how to use AI to plan a presentation without invented numbers. The multimodal-prompts FAQ still named GPT-4o, Claude 3, Gemini 1.5 and Grok 2 Vision (flagged as a follow-up in v1.6.2); it now lists the selectable models from `lib/models.ts` and their input modalities. The product fix makes the BreadcrumbList on guide pages use absolute URLs, as AI Daily articles already do.

### Added
- **New guide: how long should a prompt be?** (`lib/seo/content/guides.ts`, slug `how-long-should-a-prompt-be`) — why length is a result and not a goal, signs a prompt is too short (generic answers, repeated corrections, unstable structure) or too long (ignored rules, repeated or contradictory instructions, irrelevant background), how to keep long prompts readable (task first, delimited material, grouped rules, explicit priorities), and what changes across ChatGPT, Claude and Gemini. Two templates: expand a one-line prompt, and trim a long prompt while listing what was removed. The FAQ states plainly that there is no ideal word count and describes how Promptea's score treats length (clarity rewards a few dozen words, nothing beyond), matching `lib/engine/scoring.ts`.
- **New guide: AI prompts for presentations** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-presentations`) — where AI helps (structure, condensing, sentence titles, rehearsal), what to tell the model first (audience, outcome, time and slide budget, source material, constraints), common problems (invented figures, too much text, topic lists instead of an argument, generic visuals, confidential content), and three templates: an outline from a goal, slides from a document with every number traced to its sentence, and rehearsal questions plus a 3-slide version.
- `lib/__tests__/seo.breadcrumbs.test.ts` — breadcrumb items are absolute URLs on the configured origin.

### Changed
- **Multimodal-prompts guide FAQ refreshed** (`lib/seo/content/guides.ts`, slug `multimodal-prompts`) — "Which AI models support image inputs?" now lists the selectable models and their input modalities from the registry (verified against first-party docs on 2026-09-24 / 2026-10-09) instead of GPT-4o, Claude 3, Gemini 1.5 and Grok 2 Vision, and notes which ones are text-only. Slug unchanged.
- **Absolute breadcrumb URLs on guide pages** (`app/[lang]/guides/[slug]/page.tsx`) — the BreadcrumbList JSON-LD used bare paths (`/en/guides`) as `item`; it now uses the shared `breadcrumbJsonLd` helper with `absUrl`, so each crumb is `https://…/en/guides`, like the AI Daily article breadcrumbs. No visible change.
- Version bumped to `v1.7.1` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Known limitations / follow-ups
- **Gemini 4 Argon is missing from the registry.** It appears in the benchmarks frontier list (`google/gemini-4-argon-20261013`), and Google's models page (`https://ai.google.dev/gemini-api/docs/models`) lists `gemini-4-argon` as stable. Not added this week: a selectable entry needs capabilities, a prompting profile and a decision on the Gemini default, which deserve their own reviewed change. On the same page `gemini-3.7-flash` was not listed in the summary we fetched; worth re-checking its status in that pass.
- Breadcrumb URLs use `NEXT_PUBLIC_SITE_URL` (or `SITE_URL`), as the blog does; without it they fall back to `http://localhost:3000`.

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean
- `npm test` — all suites pass, including version-sync checks
- `npm run build` — succeeds without Firebase/Resend/OpenRouter env vars; the new guide pages prerender

---

## v1.7.0 — 2026-10-09

**A homepage hub, the analyzer at `/analyzer`, Benchmarks, a Weekly digest that actually shows the editions we sent, the Glass theme, and the mascot logo.** The homepage stops being the analyzer and becomes a compact hub: AI Daily headlines from the last 72 hours, the logo with the mascot, four entry points, secondary resources and a showcase video recorded from the real app. The analyzer moves to `/[lang]/analyzer` unchanged, and every old deep link keeps working. A new Benchmarks page ranks models per benchmark from OpenRouter's API without inventing a universal score. Promptea Weekly had a production bug — the page said "the first edition is being prepared" while two editions had already been emailed — whose root cause is fixed; Weekly is now a section of AI Daily with an archive and a shareable page per edition, and publishing is separate from sending. "Old version" is replaced by Glass.

### Added
- **Homepage hub** (`app/[lang]/page.tsx`, `components/home/*`) — minimal controls (language + theme, no navigation), the news marquee, the logo, four cards (Analyze a prompt | Find the best AI on the first row; AI Daily | Benchmarks on the second; stacked in that order on mobile, each card one full-size link with an `<h2>`), secondary links (Prompts | Guides | Models | Glossary) and the showcase video. Statically rendered with a 5-minute revalidation window.
- **News marquee** (`lib/blog/marquee.ts`, `components/home/NewsMarquee.tsx`) — published AI Daily articles whose `publishedAt` is within the last 72 hours, newest first, linking to the article. Edits never rejuvenate a story (`updatedAt` is ignored), drafts and future dates are excluded, the strip hides when nothing qualifies. Pauses on hover, on keyboard focus and with a pause button; no motion under `prefers-reduced-motion` (it becomes a scrollable row); the duplicate copy that makes the loop seamless is `aria-hidden` + `inert`, so screen readers hear each headline once; nothing moves when every headline fits.
- **Analyzer route** (`app/[lang]/analyzer/page.tsx`) — the full former homepage (analysis, optimization, per-model results, attachments, voice, Prompt of the Day, matcher handoff) with its own title, canonical and hreflang. `proxy.ts` forwards `/[lang]?prompt|purpose|target|model|handoff=…` (and the locale-less `/?prompt=…`) to `/[lang]/analyzer` with the query string intact (308); a bare `/[lang]` shows the hub. Prefill helpers (`lib/seo/prefill.ts` and the per-page builders in prompts, guides, glossary and model pages), the matcher handoff, the mode switcher, header, footer and sitemap now point at `/analyzer`.
- **Benchmarks** (`app/[lang]/benchmarks/page.tsx`, `lib/benchmarks/*`, `components/benchmarks/BenchmarkExplorer.tsx`) — data from `GET https://openrouter.ai/api/v1/benchmarks` (contract checked against the OpenRouter API reference: Bearer auth, 30 req/min, 500 req/day; items from Artificial Analysis, Design Arena and OpenRouter's own GPQA Diamond, τ-bench and search evals). Fetched on the server only with an 8 s timeout and a 6 h data cache; every row is validated individually with Zod and malformed rows are dropped and counted. One ranking per benchmark with its own metric — no universal score, no merging of non-comparable metrics, and a missing score is "not measured", never 0. Prices are shown per 1M tokens when a source reports them. The page has leaders per benchmark (grouped by category), frontier models, a table with search, provider filter, benchmark selector and sorting (shareable via `#b=`), what each benchmark measures plus its limitations, and links to Promptea's model guides and Find the best AI. Degrades honestly: live data → last valid snapshot (Firestore `benchmark_snapshots/latest`) with its age and the reason → an empty state that says why. `GET /api/benchmarks` exposes the status (live/stale/unavailable, dates, leaders) for monitoring.
- **Frontier model definition** (`lib/benchmarks/normalize.ts`) — a model is "frontier" when it ranks in the top 5 of at least one general-capability benchmark in the current snapshot (Artificial Analysis Intelligence, Coding or Agentic index; OpenRouter GPQA Diamond or τ-bench). Specialized rankings (search configurations, design arenas) are shown but don't qualify a model on their own. Stated on the page with the rank that qualifies each model.
- **Weekly digest inside AI Daily** (`app/[lang]/blog/weekly/page.tsx`, `app/[lang]/blog/weekly/[date]/page.tsx`, `components/blog/DailyTabs.tsx`) — a "News | Weekly digest" switch on AI Daily, an archive of every published edition (latest first) and one shareable page per edition keyed by its Monday (`/[lang]/blog/weekly/2026-10-05`) with a share button. `/[lang]/weekly` permanently redirects to the archive, so links in delivered emails keep working; emails now link to their own edition page. Editions are in the sitemap.
- **`publish` run mode** (`lib/newsletter/run.ts`, `app/api/internal/newsletter/run/route.ts`) — stores the week's edition as published without reading subscribers or calling Resend; idempotent (`ALREADY_PUBLISHED`), refuses weeks that have not closed (`WEEK_NOT_CLOSED`), accepts `date` for backfills. A later `live` run mails exactly what was published.
- **Weekly backfill audit** (`scripts/weekly-backfill.mjs`, `npm run weekly:backfill`) — lists the editions live runs actually delivered (from `newsletter_runs`) and makes sure each stored edition is public; `--write` repairs status only. It never regenerates content or sends. Run on 2026-10-09: both delivered editions (`promptea-weekly_2026-09-28`, `promptea-weekly_2026-10-05`) are stored and now visible; nothing needed repair. The 2026-09-25 `test` send for `promptea-weekly_2026-09-21` went only to the canary inbox and stored no content, so it is reported and not published.
- **Glass theme** (`app/globals.css`, `lib/themes.ts`, `components/GlassEnhancer.tsx`) — translucent surfaces over a mint wash, luminous edges, a soft specular highlight and depth on cards, the internal header, controls, menus and modals; the mascot green as accent; Promptea's own typefaces; light and dark materials following the system preference. Inputs, results, articles and tables sit on near-opaque panes for contrast; focus stays visible. Opaque fallback without `backdrop-filter` and under `prefers-reduced-transparency`. An optional SVG refraction runs only on the hub cards in Chromium when reduced motion/transparency are off. The WebGPU `@glass-sdk/liquid-glass` library was evaluated and not adopted: v0.0.1, React 19 + WebGPU + HTTPS only, documented Safari rendering issues, bounded scenes of at most 16 surfaces (it cannot glass over a whole page) and three new runtime dependencies.
- **Brand logo** (`public/brand/`, `components/BrandLogo.tsx`) — the supplied wordmark + mascot (source kept as `promptea-logo-mascot-source.png`), trimmed and optimized (WebP 32 KB at 960 px), plus a derived variant whose wordmark is recoloured for dark backgrounds (mascot untouched); CSS picks the rendition per theme so server HTML is identical for every theme. "Promptea" stays as accessible text, metadata and editorial name.
- **Showcase video** (`scripts/showcase/*`, `components/home/ShowcaseVideo.tsx`, `lib/showcase.ts`, `public/showcase/`) — a recording of the real v1.7.0 interface per language (WebM + MP4, poster, WebVTT captions) with the generator committed (`npm run showcase:record` / `showcase:encode`). Lazy (`preload="none"`), native controls, muted autoplay only while visible and never under reduced motion.
- **Newsletter dock** (`components/newsletter/NewsletterDock.tsx`, `components/newsletter/SubscribeForm.tsx`) — the subscription stays reachable across AI Daily (index, articles, Weekly): a sticky card in a side column on desktop and a slim bottom bar on mobile that opens a sheet. The bar reserves its own space, slides away over the footer and while a text field is focused, and can be dismissed for the session. Validation, explicit consent, language choice and the success / already-subscribed / rate-limit / error states are unchanged; one shared form replaces the two duplicated v1.5 components.

### Changed
- **AI Daily reads calmer** (`app/[lang]/blog/page.tsx`, `components/blog/*`) — a two-column layout from `lg` up with the list at a readable measure, a shorter masthead (the editorial disclosure moved under the list on every screen size), left-aligned search and facets, a quieter lead story (smaller headline, 3-line excerpt, 3 tags).
- **Header** (`components/TopBar.tsx`) — the logo replaces the text wordmark, Benchmarks joins the navigation, the current section is marked with `aria-current`, and in Glass the bar is a floating material surface. The hub renders its own minimal controls instead.
- **Find the best AI** heading names the feature instead of repeating "Promptea" under the logo.
- **Model registry** (`lib/models.ts`, re-verified against first-party docs on 2026-10-09) — added GPT-6.1 Sol (`gpt-6.1-sol`), Claude Sonnet 5.5 (`claude-sonnet-5-5`), Claude Haiku 5.5 (`claude-haiku-5-5`) and Perplexity's `xhigh` preset; GPT-6 Sol, Claude Sonnet 5 and Claude Haiku 4.5 became legacy with replacements (saved choices still resolve); the Sonar → Agent API preset mapping now follows Perplexity's docs (Sonar Pro → `fast`, Sonar Reasoning Pro → `low`). Defaults unchanged (GPT-6 Astra, Claude Opus 5.5, Gemini 3.8 Flash, Grok 4.7, DeepSeek Flash, Kimi K3, Perplexity `low`).
- **Claude Opus 5.5 rules** (`lib/engine/modelProfiles.ts`) — aligned with the official Opus 5.5 prompting guide: pasted third-party text is wrapped in `<pasted_content id="…">` / `</pasted_content id="…">` with the same short id on both tags, each on its own line; a request to show the model's reasoning becomes a request for a short explanation of the answer (the guide documents `reasoning_extraction` refusals).
- **Theme selector** — "Old version" is gone and "Glass" takes its place; Aqua, Metro and System are unchanged. A stored `classic` preference migrates to System before first paint (`LEGACY_THEME_MAP`, test-executed against the real inline script).
- Version bumped to `v1.7.0` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Fixed
- **Promptea Weekly never showed an edition in production.** `getLatestEdition` ordered `newsletter_editions` by document id **descending**, which Firestore only serves with an explicit descending `__name__` index; the project never had it, every call failed with `FAILED_PRECONDITION` (code 9, visible in the Vercel logs on every `/weekly` request), the error was swallowed, and the page rendered its empty state while `promptea-weekly_2026-09-28` and `promptea-weekly_2026-10-05` sat in Firestore with status `sent`. Edition reads now use the automatic ascending order and sort in memory (`listPublicEditions`), validate each document, strip Firestore timestamps, and distinguish "no editions" from "storage unavailable". The fake Firestore in the route tests now rejects descending `__name__` queries the way production does, so this cannot regress silently.

### Removed
- `components/newsletter/NewsletterBar.tsx` and `components/newsletter/SubscribeCTA.tsx` (merged into `SubscribeForm` + `NewsletterDock`), and the unused `newsletter.subscribe` / `newsletter.empty*` dictionary keys.

### Known limitations / follow-ups
- **Benchmarks needs `OPENROUTER_API_KEY`** in Vercel (Production + Preview). Until it is set, `/benchmarks` shows its empty state ("the data source connection is not configured yet"), and the showcase video records that state. Once set, the first successful fetch also seeds the fallback snapshot.
- GPT-6.1 Sol keeps the `gpt-guided` prompting profile (the one GPT-6 Sol used) so saved Sol choices produce the same prompt shape; OpenAI's current guide has no Sol-specific prompting advice.
- Fit scores for the new registry entries are carried over from the models they replace (providers don't publish them).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean
- `npm test` — all suites pass (new: benchmarks, marquee, Weekly archive, publish mode, proxy redirects, theme migration)
- `npm run build` — succeeds

---

## v1.6.2 — 2026-10-08

**Two new evergreen guides (meetings, spreadsheet formulas), the reasoning-models guide and ChatGPT landing moved to current models, and a real heading outline on guide pages.** The new guides target business workflows that come up every day: running meetings with AI and getting Excel/Google Sheets formulas right. The reasoning-models guide still named `o3` and the ChatGPT prompt-generator landing still named GPT-4.1/GPT-4o/o3 (both flagged as follow-ups in v1.6.1); both now use the models `lib/models.ts` marks selectable. The product improvement turns guide section titles into real headings, matching glossary and model pages.

### Added
- **New guide: AI prompts for meetings** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-meetings`) — where AI helps across the meeting cycle (agenda, notes, follow-up, recurring meetings), what a meeting-notes prompt needs (delimited source, attendees and roles, exact sections, a "not specified" rule for missing owners/dates, audience and length), risks to check before sharing (suggestions turned into decisions, wrong owners, lost dissent, sensitive content), and three templates: agenda from a goal, decisions and action items from a transcript (with a supporting quote per decision), and a follow-up message that adds nothing new.
- **New guide: AI prompts for Excel and Google Sheets formulas** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-spreadsheets`) — why formula prompts fail (the model can't see the sheet, app and locale differences, messy data, no expected result), what to include (app and locale, layout, sample rows with expected results, placement, edge cases, helper-column preference), how to verify the answer, and two templates: write a formula from sample data, and explain or fix a formula.

### Changed
- **Reasoning-models guide refreshed** (`lib/seo/content/guides.ts`, slug `reasoning-model-prompts`) — title and intro now name GPT-6, Claude Opus 5.5, Gemini, Grok and DeepSeek instead of `o3`; a new section explains how each current model sets reasoning depth with a request parameter (Opus 5.5 effort, GPT-6 effort with `low` as Astra's floor, Gemini `thinking_level`, Grok 4.7 `reasoning_effort`, DeepSeek thinking mode) instead of prompt wording; a new FAQ covers making a model think more or less. Facts come from the registry entries verified against first-party docs on 2026-09-24; the guide says so and tells readers to confirm in provider docs. Slug unchanged.
- **ChatGPT prompt-generator landing** (`lib/seo/content/landings.ts`, slug `prompt-generator-for-chatgpt`) — title and intro now name GPT-6 Astra, Sol and Luna instead of GPT-4.1, GPT-4o and o3 (legacy or deprecated in the registry) and summarize how Astra and Sol/Luna differ in prompting, per their registry `promptGuidance`.
- **Heading outline on guide pages** (`app/[lang]/guides/[slug]/page.tsx`) — section titles, "Templates" and "FAQ" are now `<h2>` and template titles `<h3>` (they were `<div>`s, so each guide had only an `<h1>`). Same classes as before; glossary and model pages already used `<h2>` this way. Screen-reader users can navigate guides by heading, and search engines get a real document outline.
- Version bumped to `v1.6.2` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Known limitations / follow-ups
- The multimodal-prompts guide FAQ still lists image-input support by older model generations ("GPT-4o and later", "Claude 3 and later", "Grok 2 Vision"). Not wrong, but dated; a candidate for a future refresh.
- The v1.6.1 note about the Perplexity Sonar → preset mapping in `lib/models.ts` still stands (no registry changes this week).
- Headings now inherit the theme's title font (`h1–h6` rule in `app/globals.css`), as on glossary and model pages, so guide section titles look slightly different than before.

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean
- `npm test` — all suites pass, including version-sync checks
- `npm run build` — succeeds without Firebase/Resend env vars; the new and refreshed guide pages prerender

---

## v1.6.1 — 2026-10-01

**Perplexity guide refreshed for the Agent API, two new evergreen guides, and Open Graph metadata on model pages.** Perplexity ended support for Sonar Chat Completions on 2026-09-27, so the Perplexity guide — which still taught Sonar and Sonar Pro — was rewritten from Perplexity's first-party Agent API docs. Two new guides cover AI prompts for work email and building a shared prompt library for a team. The product improvement adds Open Graph and Twitter Card metadata to the per-model pages (`/models/[slug]`), the last content detail pages that lacked it.

### Added
- **New guide: AI prompts for email** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-email`) — where AI saves time on work email (drafts from bullets, thread summaries, rewriting for a different reader, tone changes that keep every fact), what to put in an email prompt (reader, single action, verbatim facts, tone and length, explicit don'ts), risks to check before sending (invented commitments, changed numbers, confidential data, filler), and two templates: a draft-from-bullets prompt and a summarize-thread-and-reply prompt.
- **New guide: How to build a prompt library for your team** (`lib/seo/content/guides.ts`, slug `team-prompt-library`) — why a shared library beats private prompts, what every entry needs (task name, use/don't-use, placeholders, tested models, example, owner and review date), how to keep quality up (review, real-input testing, versioning, removing sensitive data, retiring stale prompts), and two templates: turn a working prompt into a reusable template, and review a library prompt before sharing.

### Changed
- **Perplexity guide refreshed** (`lib/seo/content/guides.ts`, slug `perplexity-prompt-guide`) — rewritten from Perplexity's Agent API docs (presets, prompt guide, Sonar migration overview). It now explains that Sonar Chat Completions support ended on 2026-09-27, how to choose between the `fast`, `low`, `medium` and `high` presets (and that `xhigh` exists for open-ended agentic work), Perplexity's own prompting advice (specific search vocabulary, capped lists, an explicit "not found" out, near-miss disclosure, structure instead of example answers), and why hard constraints belong in `web_search` filters rather than prose. Templates were updated to match (no URL requests in prose; a new deep-research brief replaces the competitive comparison template), and a new FAQ covers moving off Sonar. The slug is unchanged, so existing links keep working.
- **Open Graph and Twitter Card metadata on model pages** (`app/[lang]/models/[slug]/page.tsx`) — model detail pages now emit page-specific `openGraph` and `twitter` metadata, matching guide pages (v1.2.2), glossary term pages (v1.5.2), and the models index (v1.5.3). Shares now show the page title and description instead of the generic app metadata.
- Version bumped to `v1.6.1` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Known limitations / follow-ups
- Perplexity's current Sonar migration table recommends `fast` for Sonar Pro and `low` for Sonar Reasoning Pro, while the v1.6.0 registry (`lib/models.ts`) maps them to `low` and `medium`; the registry also has no `xhigh` preset. Not changed in this release (registry changes need their own verification pass); the refreshed guide avoids a per-model mapping.
- A few older guides and landings still name earlier model generations (e.g. `o3` in the reasoning-models guide, GPT-4.1/GPT-4o/o3 on the ChatGPT prompt generator landing). Candidates for a future refresh.

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean
- `npm test` — all suites pass, including version-sync checks
- `npm run build` — succeeds without Firebase/Resend env vars; the three refreshed/new guide pages prerender and model pages emit `og:title`

---

## v1.6.0 — 2026-09-24

**Current model lineup, Claude Opus 5.5 with its official prompting guidance, image prompts that are actually written, and a working Promptea Weekly sender.** Four changes: the model registry was re-verified provider by provider against first-party documentation; optimized prompts now follow each selected model's current prompting guidance (Claude Opus 5.5 first), instead of carrying a cosmetic "For <model>:" tip; image requests return a finished, paste-ready image prompt instead of a checklist of attributes to add; and the Promptea Weekly newsletter — which v1.5.x could render but never send — now has a signed, idempotent generation and delivery endpoint driven by a Monday routine.

### Added
- **Claude Opus 5.5** (`claude-opus-5.5`, API id `claude-opus-5-5`) — GA on 2026-09-22, 1M context, 128K output, text/image/PDF input, adaptive thinking always on with effort as the control (default `medium`). It is now the default Claude model, following Anthropic's current "start with Claude Opus 5.5 for most workloads" guidance.
- **Claude Fable 5.1** (`claude-fable-5.1`), **GPT-6 Astra / Sol / Luna** (`gpt-6-astra` is the new GPT default, per OpenAI's "when in doubt, GPT-6 Astra"), **Gemini 3.8 Flash** (new Gemini default) and **3.7 Flash**, **Grok 4.7** (new Grok default), **DeepSeek Flash** (`deepseek-flash`, V4.1, new default), and the **Perplexity Agent API presets** `fast` / `low` / `medium` / `high` (`low` is the default, Perplexity's recommended starting point).
- **Model prompting profiles** (`lib/engine/modelProfiles.ts`, `PROMPT_PROFILES` in `lib/domain.ts`) — 13 profiles, each citing the first-party guide it comes from. They decide, per model: how a short prompt handles missing details (ask vs. assume vs. "say if the sources don't answer"), how repository/agent work is specified (step list, outcome spec, permissions + autonomy, or focused files), where attached context goes (before the request for Claude and Gemini), deliverable and research lines, a model-directed closing line, and — for Opus 5.5 — concrete frontend anti-patterns. The adaptive refiner receives the same rules, and its quality gate rejects rewrites that add "think step by step" / "double-check" scaffolding to Opus 5.5 or Fable 5.1 prompts.
- **Image-prompt composer** (`lib/engine/imagePrompt.ts`) — writes the finished image prompt from a sparse request: keeps every explicit detail verbatim and resolves the missing art direction into one coherent direction (subject and pose/gaze, foreground/midground/background, composition, camera and depth of field only for photography, brushwork for illustration and painting, materials and render style for 3D, layout and hierarchy for graphic design, light direction and time of day, palette, textures, mood, aspect ratio, exclusions). Never invents identity attributes, names, brands, logos or text; no placeholders, no "8k, masterpiece" keyword spam, no contradictory directions; follows the user's language; Midjourney/Stable Diffusion syntax only when the user names the generator. JSON format returns an `image_prompt` plus a structured `art_direction`.
- **Promptea Weekly run endpoint** (`POST /api/internal/newsletter/run`, HMAC-signed with the new `NEWSLETTER_SEND_SECRET`) with `dry_run`, `test` and `live` modes (`lib/newsletter/run.ts`). Live delivery is idempotent per subscriber (Firestore delivery ledger + Resend idempotency keys), resumable within the serverless time budget, gated by `NEWSLETTER_DELIVERY_ENABLED=true`, and preceded by a canary send to `NEWSLETTER_TEST_RECIPIENTS`; every run writes a typed outcome to `newsletter_runs` with counts only, never addresses.
- **RFC 8058 one-click unsubscribe** — `POST /api/newsletter/unsubscribe` (Gmail/Yahoo call it from `List-Unsubscribe-Post`; before this release that request returned 405). Emails now include a plain-text part.
- Weekly Claude Code routine **"Promptea Weekly newsletter"**, Mondays 12:00 UTC (09:00 ART; Argentina has no DST), which dry-runs and then calls live — see the setup notes in the README.

### Changed
- **Legacy / deprecated, ids kept** so old links and telemetry resolve: Claude Opus 5 and Fable 5 (legacy, replaced by Opus 5.5 / Fable 5.1), GPT-5.6 Sol/Terra/Luna (legacy, still served; replaced by GPT-6 Sol/Luna), Gemini 3.5 Flash (Google now labels it "Legacy Flash"), Gemini 3.1 Flash-Lite (deprecated, shutdown 2027-05-07), Grok 4.5 (legacy), `deepseek-v4-flash` (legacy name now served by V4.1-Flash), and Sonar / Sonar Pro / Sonar Reasoning Pro / Sonar Deep Research (deprecated — Sonar Chat Completions is supported until 2026-09-27; mapped to the official Agent API presets). Kimi K3 is the new Kimi default (Moonshot's recommendation for general use).
- **Image routing needs generation intent.** A default-purpose prompt that merely mentions an image ("describe this photo") is no longer treated as an image-generation request; accented Spanish verbs ("generá", "creá") are now recognized.
- **"Build a landing page / website / dashboard"** requests route to implementation, not marketing copy.
- **Newsletter generation fixes** — the covered week is computed from the real weekday (v1.5.0 used the day of the month and picked the wrong Saturday on most dates); quiet weeks are sent as they are instead of being padded with a placeholder story whose link 404ed (`topStories` min 1, `tools` may be empty); tools never repeat a top story; the `/weekly` page shows the newest published or sent edition without needing a composite index.
- **Unsubscribe** — unknown or malformed tokens now show the invalid-link page (v1.5 reported success for any token); the confirmation page answers in the subscriber's language.
- Version bumped to `v1.6.0` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Fixed
- The v1.5.0 `sendNewsletter` loop counted a message as sent even when Resend returned an error (the SDK reports errors as `{ error }` rather than throwing), had no idempotency, and was never called. It was replaced by the run endpoint above.

### Status of the newsletter sender (accurate as of this release)
The v1.5.1 notes said a weekly generate-and-send routine was live. It was not: no newsletter routine existed, and no code path called the generator or the sender. v1.6.0 adds both. Delivery is **ready, not live**: after this release is deployed, live sends additionally require `NEWSLETTER_TEST_RECIPIENTS` in Vercel (the canary list) and `NEWSLETTER_DELIVERY_ENABLED=true`, followed by a `test` run.

### Environment variables (new)
| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `NEWSLETTER_SEND_SECRET` | server | for the weekly run | HMAC key shared with the weekly routine (≥32 chars). Without it the run endpoint returns 503. |
| `NEWSLETTER_TEST_RECIPIENTS` | server | for test and live sends | Comma-separated addresses (max 5) that receive test sends and the canary copy of every live send. |

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean
- `npm test` — all suites pass (new: `image.prompts`, `model.profiles`, `newsletter.run`, `newsletter.routes`)
- `npm run build` — see the pull request for the result in this environment

---

## v1.5.3 — 2026-09-24

**Three new evergreen guides + Open Graph metadata on the models index page.** This week's update adds guides on AI for research workflows, conversational prompting (multi-turn context management), and AI prompts for UX and product design. The product improvement adds Open Graph and Twitter Card metadata to the models index page, which previously inherited only the generic app title and description when shared on social platforms.

### Added
- **New guide: AI prompts for research** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-research`) — where AI adds genuine value in research (synthesizing text you provide, identifying argument gaps, hypothesis generation, literature review structure), what AI cannot do (retrieve or verify sources, guarantee citation accuracy), how to get reliable outputs (always supply source text, require inline attribution, ask the model to flag uncertainty), and two templates: a literature gap analysis prompt and a reading summary and key claims extractor.
- **New guide: Conversational prompting** (`lib/seo/content/guides.ts`, slug `conversational-prompting`) — why AI responses degrade in long conversations (context window limits, instruction drift, role confusion), techniques for maintaining context (session headers, repeating critical constraints, numbered checkpoints, explicit corrections, context handoffs), when to start a new chat, and two templates: a session header for consistent multi-turn work and a context handoff to a new session.
- **New guide: AI prompts for UX and product design** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-design`) — where AI genuinely helps in design (microcopy variants, component documentation drafts, spec critique, acceptance criteria, design alternatives), what AI cannot replace (visual judgment, user research, interaction design, brand alignment), how to brief AI for design tasks, and two templates: a UX microcopy variants prompt and a design spec critique prompt.

### Changed
- **Open Graph and Twitter Card metadata added to the models index page** (`app/[lang]/models/page.tsx`) — the models index page now emits page-specific `openGraph` and `twitter` metadata, matching what guide and glossary detail pages already have. Shares of the models index on social platforms now show the page title and description instead of the generic app metadata.
- Version bumped to `v1.5.3` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` — all suites pass, including version-sync checks
- `npm run build` — not run locally (requires Firebase env vars); no build-breaking changes introduced

---

## v1.5.2 — 2026-09-17

**Three new evergreen guides + Open Graph metadata on glossary term pages.** This week's update adds guides on prompting reasoning models, AI prompts for educators, and iterative prompt rewriting to the SEO content library. The product improvement adds Open Graph and Twitter Card metadata to the glossary term detail pages — they previously inherited only the generic app title/description when shared on social platforms, the same gap that was closed for guide pages in v1.2.2.

### Added
- **New guide: How to prompt reasoning models** (`lib/seo/content/guides.ts`, slug `reasoning-model-prompts`) — what makes reasoning models (o3, Claude thinking, Gemini thinking) different, what to specify vs. leave to the model, why explicit step-by-step instructions are often counterproductive, and two templates: a complex multi-step reasoning prompt and a structured analysis prompt with justification.
- **New guide: AI prompts for teachers and educators** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-education`) — where AI genuinely saves teacher preparation time (lesson plans, rubrics, student feedback drafts, differentiated materials, exercise generation), what AI cannot do in educational contexts and what always requires human review, and two templates: a lesson plan outline and an assessment rubric.
- **New guide: How to rewrite a prompt for better results** (`lib/seo/content/guides.ts`, slug `prompt-rewriting`) — a five-step rewriting process (diagnose first, one change at a time, explicit goal, negative constraint, add one example), the four most common structural problems in prompts, and two templates: a prompt self-critique and rewrite, and a side-by-side output comparison.

### Changed
- **Open Graph and Twitter Card metadata added to glossary term pages** (`app/[lang]/glossary/[slug]/page.tsx`) — glossary term detail pages now emit page-specific `openGraph` and `twitter` metadata, matching what guide pages have had since v1.2.2. Shares of glossary terms on social platforms now show the term title and description instead of the generic app metadata.
- Version bumped to `v1.5.2` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` — all suites pass, including version-sync checks
- `npm run build` — not run locally (requires Firebase env vars); no build-breaking changes introduced

---

## v1.5.1 — 2026-09-14

**Newsletter subscribe bar on AI Daily, homepage marquee, and weekly digest routine.** The newsletter subscription CTA moves from a full card at the bottom of the page to a compact one-line bar right below the AI Daily filter chips — click "Subscribe" to expand the inline form. The homepage gains a subtle marquee pill linking to Promptea Weekly. A cloud routine for generating and sending the weekly digest is now live.

### Changed
- **Newsletter bar replaces full-card CTA on AI Daily index** (`components/newsletter/NewsletterBar.tsx`, `app/[lang]/blog/page.tsx`) — a single-line bar with "Subscribe" button that expands into an inline form (email, language, consent) right below the filter chips, where the user's eye naturally lands after the masthead. The old full-card CTA at the bottom of the page is removed.
- **Homepage newsletter marquee** (`components/newsletter/NewsletterMarquee.tsx`, `app/[lang]/page.tsx`) — a small pill below the AI Daily promo linking to `/[lang]/weekly`, matching the existing promo-pill design language.
- Version bumped to `v1.5.1` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` — all suites pass, including version-sync checks
- `npm run build` — not run locally (requires Firebase env vars); no build-breaking changes introduced

---

## v1.5.0 — 2026-09-14

**AI Daily goes twice daily, Promptea Weekly foundation, and newsletter subscriptions.** AI Daily can now publish two stories per day — a morning edition and the existing evening edition — with cross-run deduplication and expanded editorial categories. Promptea Weekly adds a curated weekly digest page at `/[lang]/weekly` with a newsletter subscription infrastructure built on Resend, ready for email delivery in a future release.

### Added
- **Morning edition for AI Daily** (`lib/domain.ts`, `lib/blog/dates.ts`) — a new `daily-morning` edition runs alongside the existing `daily` slot. Morning stories use the `ai-morning_` document id prefix, so both editions coexist on the same day without collision. The freshness guard treats morning editions identically to daily: same-day required, backdate eligible.
- **Expanded editorial categories** (`lib/domain.ts`) — five new categories for broader coverage: `open-source`, `agents`, `benchmarks`, `business`, `energy`. Existing categories unchanged.
- **Promptea Weekly preview page** (`/[lang]/weekly`) — a public, bilingual preview of the latest weekly newsletter edition, ISR-cached, with full SEO metadata. Degrades to an empty state with subscribe CTA when no edition exists.
- **Newsletter subscription** (`POST /api/newsletter/subscribe`) — email collection with Zod validation, explicit consent checkbox, rate limiting (5/10min per IP), SHA-256 email hashing for duplicate detection. Emails are never logged, never appear in telemetry. Firestore collection `newsletter_subscribers`.
- **Newsletter unsubscribe** (`GET /api/newsletter/unsubscribe?token=...`) — one-click unsubscribe returning a bilingual confirmation page. Token-based, no email in the URL.
- **Newsletter data model** (`lib/newsletter/types.ts`) — Zod schemas for editions, stories, tools, subscribers, and the subscribe API contract.
- **Newsletter generation** (`lib/newsletter/generate.ts`) — derives weekly digest content from the AI Daily archive. Ranks articles by importance, extracts tools/launches, and builds bilingual content. No independent fact claims — every story traces to a published AI Daily article.
- **Newsletter email rendering** (`lib/newsletter/email.ts`) — produces email-safe HTML with inline styles for delivery through Resend. Delivery gated behind `NEWSLETTER_DELIVERY_ENABLED` (default `false`).
- **Subscribe CTA** (`components/newsletter/SubscribeCTA.tsx`) — lightweight inline subscription form placed on the AI Daily index, article pages, and the weekly preview page. No popups, no interstitials.
- **Newsletter edition viewer** (`components/newsletter/WeeklyEditionView.tsx`) — renders hero, top stories, tools, editorial, and sponsor sections in Promptea's design language.
- **Run log observability** (`lib/blog/server.ts`) — `recordRun` now stores `edition`, `slot` (morning/evening), and `deduplicatedAgainst` for cross-run auditing.

### Changed
- **Privacy page updated** for newsletter data: discloses what subscriber information is stored, how it is used, the email provider (Resend), and the unsubscribe mechanism. Both EN and ES.
- **Footer** gains a "Weekly" / "Semanal" link to the newsletter preview.
- **Sitemap** includes `/[lang]/weekly`.
- Version bumped to `v1.5.0` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Intentionally NOT enabled
- **Newsletter email delivery** is architecturally complete but disabled by default. `NEWSLETTER_DELIVERY_ENABLED` must be set to `true`, `promptea.me` must be verified in Resend, and `RESEND_API_KEY` must be configured in Vercel before emails will send.
- **Advertising** (ads implementation deferred to v1.5.1). The existing ad scaffolding (`AdSlot`, gtag conversion tracking) is unchanged.

### Environment variables (new)
| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `NEWSLETTER_DELIVERY_ENABLED` | server | no | Gate for email sending. Default `false`. |
| `RESEND_API_KEY` | server | for delivery | Resend API key. Not needed until delivery is enabled. |
| `NEWSLETTER_FROM_ADDRESS` | server | for delivery | Sender address (default `Promptea Weekly <weekly@promptea.me>`). |

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` — all suites pass, including version-sync, newsletter schema, morning-edition, and subscribe-API tests
- `npm run build` — not run locally (requires Firebase env vars); no build-breaking changes introduced

---

## v1.4.7 — 2026-09-10

**Three new evergreen guides + quality ring accessibility fix.** This week's update adds AI prompts for software developers, negative prompting, and AI prompts for content creators to the SEO content library. The product improvement adds `role="img"` and an `aria-label` to the QualityRing container in ScoreCard: previously the SVG was `aria-hidden` but the overlaid score text had no grouping or accessible label, so screen readers had to assemble the score from disconnected text fragments. Now they announce it as a single, complete description.

### Added
- **New guide: AI prompts for software developers** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-developers`) — where AI genuinely saves developer time (code review, PR descriptions, debugging, documentation, explaining unfamiliar code), what AI cannot reliably do in development and what to verify, and two templates: a structured code review prompt and a PR description generator.
- **New guide: Negative prompting** (`lib/seo/content/guides.ts`, slug `negative-prompting`) — why negative constraints matter, the most useful constraint categories (format, tone, content scope, length, output type), how to write constraints that actually stick (specificity, position, pairing with positives, limiting count), and two templates: a constrained rewrite prompt and an email with strict format constraints.
- **New guide: AI prompts for content creators** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-content-creators`) — where AI fits in a content workflow (ideation, scripting, repurposing, SEO support, first drafts), how to preserve your voice when using AI, the content types where AI saves the most production time, and two templates: a video script outline and a content repurposing prompt that outputs LinkedIn, Twitter/X thread, and email newsletter formats simultaneously.

### Changed
- **Quality ring `role="img"` and `aria-label` added** (`components/results/ScoreCard.tsx`) — the `QualityRing` container `div` now has `role="img"` and `aria-label="{score}% — {qualLabel}"`, and the overlaid text `div` is marked `aria-hidden`. Previously, assistive technology had to parse the score, quality label text, and qualitative label from separate, unlabelled elements. Now screen readers announce the ring as a single semantic image with a complete description.
- Version bumped to `v1.4.7` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` (Vitest) — all suites pass, including version-sync and changelog-page parity checks
- `npm run build` — not run (requires env vars for Firebase/Groq); no build-breaking changes introduced

---

## v1.4.6 — 2026-09-03

**Three new evergreen guides + feedback input accessibility fix.** This week's update adds AI prompts for legal teams, AI prompts for finance teams, and a context engineering guide to the SEO content library. The product improvement adds an `aria-label` to the feedback text input in the results panel: the input previously had only a `placeholder` attribute, which is not treated as an accessible label by screen readers.

### Added
- **New guide: AI prompts for legal teams** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-legal`) — where AI genuinely helps legal teams (contract clause drafting, document review for specific issues, case law summarization, structured data extraction from agreements), what AI cannot do in legal work and what to verify, and two templates: a contract clause first draft and a targeted contract review for a specific risk.
- **New guide: AI prompts for finance teams** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-finance`) — where AI saves finance teams real time (earnings call summarization, variance commentary drafting, financial statement analysis, board deck commentary, model documentation), what AI cannot do in finance and what to verify, and two templates: an earnings call structured summary and a variance commentary draft.
- **New guide: Context engineering** (`lib/seo/content/guides.ts`, slug `context-engineering`) — what context engineering is and how it differs from prompt engineering, practical patterns for high-quality context (ordering, term definitions, separating background from instruction, negative constraints, aggressive trimming for long documents), and two templates: a structured context template for document-based tasks and a multi-document synthesis template with an explicit context budget.

### Changed
- **Feedback input `aria-label` added** (`components/results/FeedbackBar.tsx`) — the optional reason text input in the post-result feedback bar previously had only a `placeholder` attribute. Placeholder text is not announced as a label by screen readers, leaving the input unlabelled for assistive technology users. An `aria-label` matching the placeholder value is now present on the element.
- Version bumped to `v1.4.6` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` (Vitest) — all suites pass, including version-sync and changelog-page parity checks
- `npm run build` — not run (requires env vars for Firebase/Groq); no build-breaking changes introduced

---

## v1.4.5 — 2026-08-31

**Three new evergreen guides + duplicate-slug fix.** This week's update adds AI prompts for customer support, structured output prompting, and AI prompts for HR and recruiting to the SEO content library. The product improvement fixes a duplicate slug introduced in v1.4.4: the guide "How to write better prompts for Claude" was accidentally assigned the same slug (`claude-prompt-guide`) as the earlier v1.1.4 guide, making it unreachable via its own URL. The slug is renamed to `better-prompts-for-claude`, giving it a live, accessible route for the first time.

### Added
- **New guide: AI prompts for customer support** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-customer-support`) — where AI fits in support workflows (ticket replies, FAQ drafting, escalation summaries), how to keep AI replies on-brand, and two copy-paste templates: a first-response ticket reply and an escalation summary for specialist handoff.
- **New guide: Structured output prompting** (`lib/seo/content/guides.ts`, slug `structured-output-prompting`) — the five most common reasons structured output prompts fail (no schema, prose leakage, hallucinated fields, nested-structure mismatch, inconsistent date formats), the four elements of a reliable structured output prompt, and two templates: data extraction to JSON and a structured comparison table.
- **New guide: AI prompts for HR and recruiting** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-hr`) — where AI saves HR teams real time (job descriptions, interview questions, evaluation summaries), what AI cannot do in hiring and what to verify, and two templates: a job description first draft and a structured interview question set.

### Fixed
- **Duplicate slug resolved** (`lib/seo/content/guides.ts`) — the guide added in v1.4.4 under the title "How to write better prompts for Claude" was stored with slug `claude-prompt-guide`, which was already in use by the v1.1.4 guide "Prompts for Claude". Because `getGuide()` uses `.find()`, the v1.4.4 guide was effectively unreachable at `/guides/claude-prompt-guide`. It is now at `better-prompts-for-claude`, which is a live, accessible route. The v1.1.4 guide at `claude-prompt-guide` is unchanged.

### Changed
- Version bumped to `v1.4.5` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` (Vitest) — all suites pass, including version-sync and changelog-page parity checks
- `npm run build` — not run (requires env vars for Firebase/Groq); no build-breaking changes introduced

---

## v1.4.4 — 2026-08-20

**Three new evergreen guides + ARIA tab accessibility fix.** This week's update adds summarization templates, a Claude-specific prompting guide, and AI prompts for sales teams to the SEO content library, and ships a small accessibility improvement: the Improved/Original tab widget in the results panel now has complete ARIA wiring (`id` on tabs, `aria-controls` + `aria-labelledby` on the tabpanel) so screen readers correctly announce which tab is active and which panel it controls.

### Added
- **New guide: Prompt templates for summarization** (`lib/seo/content/guides.ts`, slug `prompt-templates-for-summarization`) — why most summarization prompts fail, what makes one reliable, and two copy-paste templates: a document/article summary and a structured meeting-notes summary with decision/action-item tables.
- **New guide: How to write better prompts for Claude** (`lib/seo/content/guides.ts`, slug `claude-prompt-guide`) — where Claude stands out (long context, complex instruction-following, calibrated uncertainty), how to structure requests for it, and two templates: a structured document analysis prompt and a voice-preserving editing prompt.
- **New guide: AI prompts for sales teams** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-sales`) — where AI fits in a sales workflow, how to avoid generic-sounding output, and two templates: a cold outreach first-touch email and a proposal executive summary.

### Changed
- **ARIA tab wiring in the result panel** (`components/results/OptimizedPromptPanel.tsx`) — each tab button now has an `id` (`tab-improved` / `tab-original`) and `aria-controls="prompt-tabpanel"`; the tabpanel div now has `id="prompt-tabpanel"` and `aria-labelledby` pointing to the active tab. Previously the tab pattern used `role="tab"` and `aria-selected` but lacked the id/controls/labelledby wiring required for complete ARIA compliance.
- Version bumped to `v1.4.4` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` (Vitest) — all suites pass, including version-sync and changelog-page parity checks
- `npm run build` — not run (requires env vars for Firebase/Groq); no build-breaking changes introduced

---

## v1.4.3 — 2026-08-13

**Three new evergreen guides + copy-original UX fix.** This week's update adds Perplexity prompting, a systematic prompt-debugging method, and AI prompts for product managers to the SEO content library, and ships a small UX improvement: the original-prompt view in the result panel now has a copy button so users can grab either version without switching tabs or manually selecting text.

### Added
- **New guide: Prompts for Perplexity** (`lib/seo/content/guides.ts`, slug `perplexity-prompt-guide`) — when to choose Perplexity over a static model, how to constrain source types, patterns for current-state research and competitive comparisons, and two copy-paste templates (sourced research and live comparison).
- **New guide: How to debug a prompt that gives bad output** (`lib/seo/content/guides.ts`, slug `prompt-debugging`) — the six most common prompt failure modes, a five-step debugging process, and templates for prompt self-diagnosis and output comparison.
- **New guide: AI prompts for product managers** (`lib/seo/content/guides.ts`, slug `ai-prompts-for-product-managers`) — where AI saves PMs real time (specs, synthesis, prioritization, stakeholder communication), how to get reliable structured output, and templates for lean PRD drafts and user-interview synthesis.

### Changed
- **Copy button added to the original-prompt view** (`components/results/OptimizedPromptPanel.tsx`) — previously the copy button only appeared on the improved-prompt tab; users switching to the original view to compare had no way to copy it without selecting all. The button now appears symmetrically on both tabs with independent confirmation state.
- Version bumped to `v1.4.3` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on files changed in this release
- `npm test` — `lib/__tests__/version.sync.test.ts` passes at v1.4.3; full suite see PR description
- `npm run build` — see PR description

---

## v1.4.2 — 2026-08-08

**The AI Daily index reads like a blog, not a control panel.** v1.4.1 gave the section real filtering; it also gave the index a filter panel that greeted every reader with a row of controls before a single headline. This release is a design pass over that same page: the filtering behaviour is untouched, but the search field is promoted to the top as the one obvious way in, the remaining filters step back into a compact secondary control, and the article list is rebuilt as a spacious single-column editorial read. Nothing about what you can filter by has changed — only how much of it the page puts in front of you.

### Changed
- **Search promoted to the primary control on the AI Daily index** (`/[lang]/blog`) — the filter panel is replaced by a single prominent search field styled to match the prompt input on the homepage, so the section opens with one clear action instead of a form. Company, edition, category, date-range and sorting are unchanged in behaviour and still live in the query string; they now sit behind a compact, low-profile control rather than occupying the top of the page.
- **Article listing rebuilt as a single-column editorial list** — wider measure, more vertical breathing room, and a stronger typographic hierarchy between headline, deck and metadata, replacing the denser grid-style listing. The result is a page you read down rather than scan across.
- **Featured-article treatment held back until the archive earns it** — the index simply shows the latest articles, newest first. A dedicated lead-story treatment only makes sense once there is enough published history for a "featured" pick to mean something; with an archive this young it would have singled out an article for no editorial reason. It returns when the archive is large enough to justify it.
- Version bumped to `v1.4.2` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Validated
- `npx tsc --noEmit` — clean
- `npx eslint` — clean on the files changed in this release
- `npm test` — `lib/__tests__/version.sync.test.ts` passes at v1.4.2; full suite see PR description
- `npm run build` — see PR description

---

## v1.4.1 — 2026-08-08

**AI Daily grows an archive and a week.** The section shipped in v1.4.0 as a single daily story with a chronological index; three days in, that index is already something you need to search rather than scroll. This release adds reader-facing filtering built as a plain GET form — every filtered view is a real, shareable, crawlable URL that works without JavaScript — plus two weekly editions (a Saturday week-in-review and a Sunday week-ahead) alongside the daily story, and a disclosed backdate mechanism for the case the same-day rule was too strict for: a genuinely important event that surfaced late.

### Added
- **Filtering and search on the AI Daily index** (`lib/blog/filters.ts`, `/[lang]/blog`) — full-text search across headlines, decks and tags (accent- and case-insensitive), plus filters by company, edition, category and event-date range, and newest/oldest sorting. Implemented as a plain `GET` form: state lives entirely in the query string, so a filtered view is a real URL you can share, bookmark, and crawl, back/forward works, and the whole thing functions with JavaScript disabled. Filtering, faceting and pagination are pure functions over the fetched cards, unit-testable without Firestore.
- **Weekly editions** (`BLOG_EDITIONS` in `lib/domain.ts`) — alongside the `daily` story, a Saturday `weekly-recap` ("the week in review") and a Sunday `week-ahead` ("what to watch"). Each carries the range it covers (`coveredFrom`/`coveredTo`), is labelled as such on the card and the article, and is filterable as its own edition.
- **Disclosed backdating for daily stories** — a daily article about an earlier event can now be published, but only deliberately: the request must pass an explicit override *and* state a reason, the event may be at most `MAX_BACKDATE_DAYS` (14) days old, and the stated reason together with both the event date and the publication date is rendered visibly on the article. Nothing is quietly re-dated. The automated routine is not permitted to use the override — it remains a same-day publisher.

### Changed
- **Per-edition document ids and idempotency keys** (`editionDocId`, `editionIdempotencyKey`) — the id is now derived from the editorial date *and* the edition rather than the date alone, so a Saturday can legitimately carry both the weekly recap and a breaking daily story without either overwriting the other. The retry guarantee is unchanged: a re-run of the same edition on the same date still addresses the same document.
- **Freshness guard extended rather than relaxed** (`checkFreshness`) — it now takes the edition and the backdate override and returns whether the result was backdated and by how many days. Weekly editions cannot be backdated at all (they are dated the day they run), and a post-dated event is still refused for every edition, override or not.
- **Filtered views are excluded from indexing** — any `/[lang]/blog` request carrying filter parameters is marked `noindex, follow` with its canonical pointing at the clean index, so filter permutations do not compete with the section as duplicate content while the clean index and every article stay fully indexable.
- **AI Daily moved up in the header**, now sitting directly after Best AI instead of at the end of the navigation, plus a homepage promo block introducing the section.
- Version bumped to `v1.4.1` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Fixed
- **Same-date edition collision** — under v1.4.0 the Firestore document id was `ai-daily_<date>`, so a second article on the same editorial date resolved to the existing document and reported `ALREADY_PUBLISHED`. With weekly editions that would have made a Saturday recap and a Saturday breaking story mutually exclusive; per-edition keys remove the collision.

### Validated
- `npx tsc --noEmit` — clean
- `npx eslint` — clean on the files changed in this release
- `npm test` — `lib/__tests__/version.sync.test.ts` passes at v1.4.1; full suite see PR description
- `npm run build` — see PR description

---

## v1.4.0 — 2026-08-08

**AI Daily**: Promptea gains a bilingual editorial section — one verified, source-backed story about AI per day, at `/en/blog` and `/es/blog`. Articles live in Firestore (collection `blog_posts`) instead of being shipped as static content, they are published through a signed internal API by an automated routine that never holds Firebase credentials, and a same-day freshness rule keeps the section from quietly going stale.

### Added
- **AI Daily section** (`/[lang]/blog`) — a bilingual, paginated index of published articles plus per-article pages at `/[lang]/blog/[slug]`. Content is read from Firestore (`blog_posts`), server-rendered and ISR-cached. If Firestore is unreachable the section renders empty; the rest of the site is unaffected and the build still succeeds.
- **Source-backed article pages** — each article shows its sources (title, publisher, link, primary/secondary), a "why this matters" block, key takeaways, estimated reading time, and a visible correction notice when one has been issued. A story with a single source must carry an explicit justification for it.
- **Publication states** — `draft`, `published`, `corrected`, `archived`. Only `published` and `corrected` are public; drafts and archived posts are excluded from listings, article routes, the sitemap, and the feeds.
- **Same-day freshness guard** — an article's verified *event* date must equal its publication date in `America/Argentina/Buenos_Aires`. The event date is stored separately from the publication timestamp, and stale stories are rejected server-side rather than merely hidden in the UI.
- **Internal publishing API** (`POST /api/internal/blog/publish`) — authenticated with HMAC-SHA256 request signing over the raw body, a ±5-minute replay window, single-use nonce rejection, and a payload-size limit. Firebase credentials stay server-side; the automated publishing routine holds only a publish-only secret.
- **Idempotent daily publication** — the Firestore document id is derived from the editorial date and creation runs inside a transaction, so a retried or duplicated run cannot create a second article for the same day.
- **Blog SEO** — per-article canonical URL with EN/ES `hreflang` alternates, `NewsArticle` and `BreadcrumbList` structured data, sitemap integration for every published article, an RSS 2.0 feed per locale, and generated OpenGraph cover images.
- **Run log** (collection `blog_runs`) — one typed outcome recorded per execution: `PUBLISHED`, `ALREADY_PUBLISHED`, `NO_ELIGIBLE_STORY`, `RESEARCH_FAILED`, `VERIFICATION_FAILED`, `PUBLICATION_FAILED`.

### Changed
- `sitemap.xml` now covers the blog index and every published article per locale, degrading to the previous static route set when Firestore is unavailable.
- README documents the AI Daily methodology, the primary/secondary source-verification policy, the manual publish and correction procedures, the run-outcome troubleshooting table, and the new `BLOG_PUBLISH_SECRET` variable.
- Version bumped to `v1.4.0` (`package.json`, `package-lock.json`, `lib/version.ts`).

### Fixed
- **Public changelog page drift** (`app/[lang]/changelog/page.tsx`): the page had fallen one release behind — its newest card was v1.3.1 while `CHANGELOG.md`, `package.json`, `package-lock.json` and `lib/version.ts` were all at v1.3.2. The missing v1.3.2 card (three new SEO guides + the sitemap completeness fix) was reconstructed from release history and inserted, and this release's card sits above it. The drift was possible because the version-sync suite checks the manifests and `CHANGELOG.md` but not the rendered changelog page.

### Validated
- `npm run typecheck` — clean
- `npm run lint` — clean on the files changed in this release
- `npm test` — `lib/__tests__/version.sync.test.ts` passes at v1.4.0; full suite see PR description
- `npm run build` — see PR description

---

## v1.3.2 — 2026-08-06

Weekly update: three new SEO guides (Kimi prompts, data analysis prompts, AI learning prompts) and a sitemap completeness fix — four public routes (`/best-ai`, `/prompts/code`, `/prompts/image`, `/prompts/marketing`) were missing from `sitemap.xml`.

### Added
- **New guide: Prompts for Kimi** (`/guides/kimi-prompt-guide`) — how to use Kimi's large context window for long-document Q&A, multi-source research synthesis, and precise document anchoring. Covers section marking, source citation, and handling conflicting sources. Templates: long-document Q&A with source anchoring, and multi-source research synthesis.
- **New guide: AI prompts for data analysis** (`/guides/data-analysis-prompts`) — prompt templates for SQL generation, trend identification, and data interpretation. Covers schema provision, constraint specification, logic verification, and avoiding hallucinated column names. Templates: SQL query from plain-English requirements, and trend analysis and interpretation.
- **New guide: AI prompts for learning** (`/guides/ai-prompts-for-learning`) — how to use AI as a calibrated tutor for explaining concepts, testing comprehension, and building study plans. Covers level calibration, the Feynman test prompt, and accuracy verification. Templates: calibrated concept explanation, and study plan for a specific topic.

### Fixed
- **Sitemap completeness** (`app/sitemap.ts`): four public routes were absent from `sitemap.xml` — `/[lang]/best-ai`, `/[lang]/prompts/code`, `/[lang]/prompts/image`, and `/[lang]/prompts/marketing`. All four are now included with appropriate `changeFrequency` and `priority` values. This is a pure SEO improvement; no routing or content was changed.

### Changed
- Version bumped to `v1.3.2` (`package.json`, `package-lock.json`, `lib/version.ts`).
- **Guides index SEO description** updated to mention Kimi, data analysis, and AI learning prompts.

### Validated
- `npm run lint` — clean (no new errors introduced)
- `npm test` — see PR description
- `npm run typecheck` — see PR description
- `npm run build` — see PR description

---

## v1.3.1 — 2026-08-04

Post-release polish for v1.3.0: the public changelog page catches up, and the two features new users hit first (voice dictation and the Best-AI mode) explain themselves better.

### Added
- **Changelog page catch-up** (`/[lang]/changelog`): the page had stopped at v1.2.0 — it now documents v1.2.1, v1.2.2, v1.2.3, v1.3.0, and this release, fully bilingual (EN/ES) and consistent with `CHANGELOG.md`.
- **Voice recorder explainer**: an idle-state hint next to the mic button ("Prefer talking? Dictate your prompt with the mic…" / "¿Preferís hablar? Dictá tu prompt con el micrófono…") so the feature is self-describing in both modes. New `voice.hint` dictionary key (EN/ES parity test-enforced).
- **"New? See how it works →" on Find the Best AI**: the help modal now also exists on `/[lang]/best-ai` with mode-specific steps — paste/dictate, signal detection, deterministic comparison, recommendation with confidence/ties, and the one-click handoff to Improve Prompt. `HowItWorks` gained a `mode` prop ("improve" | "best-ai") with per-mode bilingual copy.

### Improved
- Analyzer help modal copy: step 2 now mentions voice dictation, and the intro's step count is correct ("Five quick steps" — it said three while listing five).

### Changed
- Version bumped to `v1.3.1` (`package.json`, `package-lock.json`, `lib/version.ts`).

---

## v1.3.0 — 2026-08-04

Major release: Promptea becomes a two-mode prompt utility — **Improve Prompt** (the evolved analyzer) and **Find the Best AI** (a new deterministic AI/model matcher) — with voice input in both modes, a fully personalized shape-preserving refinement engine (no more fixed `PROMPTEA:` template), a complete visual redesign around the **Aqua** (light) and **Metro** (dark) themes plus an **Old version** theme for users who prefer the previous look, and general app feedback stored in Firestore instead of opening an email client.

### Added
- **Find the Best AI mode** (`/[lang]/best-ai`) — paste a prompt and get a deterministic, explainable recommendation of which AI fits it best. Route-addressable (refresh, deep links, back/forward, and locale switches preserve the mode), with a prominent keyboard-accessible mode switcher shared by both experiences.
- **Deterministic matcher engine** (`lib/matcher/`) — versioned rubric (`RUBRIC_VERSION`) of 24 independently testable signals (repo paths, shell commands, git workflow, citations, recency, strict JSON, multimodal references, creative writing, translation…) feeding weighted evidence into 15 match categories; scoring against verified per-model capability data with hard capability gates (e.g. models without native search cannot win research prompts); high/medium/low confidence plus explicit tie handling with a deciding-factor explanation. Interaction profiles distinguish **Claude Code and other repo coding agents from plain chat** — an agent environment is never treated as just another model. An LLM never chooses or reorders the ranking; explanations are deterministic bilingual templates that cite the detected signals.
- **Matcher → optimizer handoff** — "Improve my prompt for this AI" transfers the full prompt with the recommended target, model, and detected purpose preselected via a sessionStorage contract (`promptea:handoff`) with a URL-prefill fallback; no copy-paste, no length limits.
- **Voice input in both modes** (`components/voice/`, `POST /api/transcribe`) — MediaRecorder capture with recording timer, cancel, 2-minute cap and automatic media-track cleanup; server-side transcription through Groq `whisper-large-v3-turbo` (override with `GROQ_TRANSCRIPTION_MODEL`); mime/size validation, typed bilingual errors for every failure class, and a mandatory review step — transcripts are editable and nothing is analyzed until the user decides. Audio is never stored or logged.
- **General app feedback → Firestore** (`POST /api/app-feedback`, collection `app_feedback`) — modal with optional category (bug/suggestion/design/result quality/other), Zod validation, client+server cooldowns, success/error states. Stores message, category, locale, page/mode, app version, theme, anonymous session hash, and coarse UA class — never the user's prompt, never an email address.
- **Model registry capability data** (`lib/models.ts`) — every selectable entry now carries verified `capabilities` (modalities, context window, latency class, structured-output/tool-use/native-search flags, reasoning tier, coding-agent fit, 15-category task-fit scores, per-model prompt guidance in ES+EN) and `interactionProfiles`; re-verified against official provider docs on 2026-08-03 (new entries incl. `claude-opus-5`, `gemini-3.6-flash`, `kimi-k3`; `gpt-o3` marked deprecated per OpenAI's shutdown schedule).
- **Privacy-safe operational telemetry** (`POST /api/telemetry/app` + match events in `/api/match`) — mode opened, matcher submitted/recommendation category, handoff, voice started/succeeded/failed by typed reason. No prompt content, no transcripts, no audio, ever.

### Changed
- **The optimized prompt no longer starts with the `PROMPTEA: vX / MODEL / PURPOSE / TASK_TYPE` header.** Version, model, purpose, strategy, and engine metadata are returned as structured result metadata and shown in the UI — never inserted into the text you copy. The JSON output format keeps `promptea_version` as machine-readable data.
- **Shape-preserving personalization** (`lib/engine/shapes.ts`) — each refinement strategy now produces its own output shape gated by complexity: short natural messages stay short (light path with a single guarded clarifier line), repo/agent tasks get objective/steps/validation structure, data prompts get schema+rules+output, image prompts get visual attributes, translations get preserve rules, and already-strong prompts are returned with minimal or no edits (`already_optimized`). Idempotency no longer depends on a header: re-analysis extracts the core from the shape's registered headings and rebuilds byte-identically; v1.2-era headers are stripped and migrated into the new shapes.
- **Adaptive refiner** rewritten around shape mirroring (format, formality, and voice of the original preserved; sections only when the task needs them) with the quality gate now rejecting metadata headers instead of requiring them. All existing protections remain: protected literals, language preservation, format retention, no task-answering, bounded growth, one bounded repair, typed fallback reasons.
- **Themes: Aqua, Metro, Old version.** Aqua (light) faithfully ports pro-all-in-one's macOS Liquid Glass system — layered radial wash, saturate(200%)+blur(32px) glass cards with inset hairlines, Apple accent palette, SF-stack typography. Metro (dark) ports the Windows 8 Metro system — flat `#1A1A1A` tiles, azure `#0078D7`, Segoe UI light type ramp, azure focus rectangles, and the universal no-radius/no-shadow rule. "Old version" (Versión anterior) preserves the previous Día/Atardecer look (system-preference aware) with the previous fonts, as a gift for users who prefer it. System preference maps to Aqua (light) / Metro (dark); legacy stored themes migrate automatically (`light`/`paper`→Aqua, `dark`/`night`→Metro) before first paint; the semantic token architecture is unchanged, and the last hardcoded palette classes were migrated to tokens.
- Footer/results copy updated for the header-free output; analyzer page gains the mode switcher; top navigation links both modes.

### Removed
- The `mailto:` general-feedback flow and the dead `/api/share-feedback` Resend route (unreferenced since v1.2.0 and non-functional in production — `RESEND_API_KEY` was never configured). Result-level helpfulness feedback (`/api/feedback`) is unchanged.
- The `PROMPTEA_PROMPT_VERSION` env override (it only versioned the removed header). The Day/Dusk/Night/Paper theme registry (replaced as described above; stored values migrate).

### Validated
- See the v1.3.0 PR description for the full validation matrix (lint, typecheck, tests, build, and the manual QA matrix across themes × modes × locales × viewports).

---

## v1.2.3 — 2026-07-30

Weekly update: three new SEO guides (zero-shot prompting, GPT prompt guide, and AI brainstorming prompts) and a copy localization fix — the "Templates" section heading on guide pages now correctly reads "Plantillas" in Spanish.

### Added
- **New guide: Zero-shot prompting** (`/guides/zero-shot-prompting`) — when zero-shot works vs. when to switch to few-shot, how to fix inconsistent zero-shot results without adding examples, and the constraints (format, length, edge-case rules) that make instruction-only prompts reliable. Templates: zero-shot task with format and constraints, and zero-shot classification with decision rules.
- **New guide: Prompts for GPT** (`/guides/gpt-prompt-guide`) — how to write prompts optimized for GPT and ChatGPT models, including labeled format templates, constraint block patterns, instruction placement for long documents, and self-verification requests. Templates: structured task with a labeled format template, and constrained data extraction.
- **New guide: AI brainstorming prompts** (`/guides/brainstorming-prompts`) — why AI brainstorming defaults to generic ideas, and the techniques that produce better output: banning obvious categories, forced diversity angles, cross-domain combinations, and separating generation from evaluation. Templates: divergent idea generation with forced diversity, and idea evaluation and filtering.

### Improved
- **Guide detail pages: "Templates" section heading now localized** (`app/[lang]/guides/[slug]/page.tsx`). The heading was hardcoded as "Templates" for both English and Spanish. It now reads "Plantillas" in Spanish — a small copy clarity fix consistent with the rest of the Spanish UI.
- **Guides index SEO description** updated to mention zero-shot prompting, GPT, and brainstorming alongside the existing catalog.

### Changed
- Version bumped to `v1.2.3`. `package.json`, `package-lock.json`, and `lib/version.ts` updated consistently. Optimized prompt header will carry `PROMPTEA: v1.2.3`.

### Validated
- `npm run lint` — clean (no output, no errors introduced by this update; pre-existing `ERR_MODULE_NOT_FOUND` only appears without `npm ci`)
- `npm test` — 159/159 tests pass across 16 test files; all 33 `dataset.calibration.test.ts` tests pass; version sync tests pass at v1.2.3
- `npm run typecheck` — clean (no output)
- `npm run build` — see PR description

---

## v1.2.2 — 2026-07-23

Weekly update: three SEO guides covering prompt chaining, AI writing prompts, and multimodal prompts; plus guide-page Open Graph and Twitter Card metadata.

### Added
- **New guide: Prompt chaining** (`/guides/prompt-chaining`) — how to decompose complex tasks into sequential AI steps. Covers the three core chaining patterns (sequential, branching, looping), when chaining is worth the overhead, and common failure modes including unvalidated intermediate outputs and missing stop conditions. Templates: data extraction pipeline (extract → validate → format) and a research-to-report chain.
- **New guide: AI writing prompts** (`/guides/ai-writing-prompts`) — writing prompts that produce structured, on-brand content for blogs, emails, and creative pieces. Covers the five elements a writing prompt needs beyond the topic (audience, tone, format, length, avoidance list), tone and voice control techniques, and common writing prompt mistakes. Templates: blog post outline with audience and tone, and a professional email from bullet notes.
- **New guide: Multimodal prompts** (`/guides/multimodal-prompts`) — how to write prompts when the input includes images, screenshots, or PDFs. Covers what multimodal models can and cannot do reliably, how to direct AI attention with spatial anchors and context descriptions, and common mistakes like missing output format constraints. Templates: visual data extraction to JSON, and document Q&A with source citation.

### Improved
- **Guide detail pages now emit page-specific Open Graph and Twitter Card metadata** (`app/[lang]/guides/[slug]/page.tsx`). Previously, guide detail pages set only `title`, `description`, and `canonical` — the `openGraph` and `twitter` blocks were inherited from the root layout, meaning social sharing previews showed the generic Promptea title and description instead of the guide's own. Each guide detail page now explicitly sets `openGraph.title`, `openGraph.description`, `openGraph.type: "article"`, `openGraph.locale`, `twitter.card`, `twitter.title`, and `twitter.description`. This improves click-through rates from social shares.
- **Guides index SEO description** updated to mention prompt chaining, AI writing prompts, and multimodal prompts alongside the existing catalog.

### Changed
- Version bumped to `v1.2.2`. `package.json`, `package-lock.json`, and `lib/version.ts` updated consistently. Optimized prompt header will carry `PROMPTEA: v1.2.2`.

### Validated
- `npm run lint` — pre-existing errors in other files (none introduced by this update)
- `npm test` — header invariant tests auto-resolve to v1.2.2 via `APP_VERSION`; 14 `dataset.calibration.test.ts` score-range failures are pre-existing (confirmed on base branch)
- `npm run typecheck` — see PR description
- `npm run build` — see PR description

---

## v1.2.1 — 2026-07-16

Weekly update: three SEO guides and a structured-data improvement.

### Added
- **New guide: System prompts** (`/guides/system-prompts`) — how to write persistent instructions for ChatGPT, Claude, and Gemini that shape every response without repeating yourself. Covers persona, scope, format defaults, escalation rules, and common mistakes. Templates: customer support assistant system prompt and writing assistant with style constraints.
- **New guide: AI translation prompts** (`/guides/translation-prompts`) — templates for translating content with AI that preserve meaning, tone, and register. Covers register guidance, domain glossaries, format preservation, and length drift prevention. Templates: document translation with register and glossary, and UI strings batch translation.
- **New guide: Image generation prompts** (`/guides/image-generation-prompts`) — how to write image prompts for DALL-E, Gemini Imagen, and similar models with consistent, intentional results. Covers subject, style, composition, lighting, color palette, and negative constraints. Templates: photorealistic product image and illustrated explainer diagram.

### Improved
- **BreadcrumbList JSON-LD on guide pages**: each guide detail page (`/[lang]/guides/[slug]`) now emits a `BreadcrumbList` structured data block alongside the existing `FAQPage` block. This enables breadcrumb paths in Google search result snippets, improving click-through rates and contextual visibility for guide pages.
- **Guides index SEO description** updated to mention system prompts, translation, and image generation guides alongside the existing catalog.

### Changed
- Version bumped to `v1.2.1`. `package.json`, `package-lock.json`, and `lib/version.ts` updated consistently. Optimized prompt header will carry `PROMPTEA: v1.2.1`.

### Validated
- `npm run lint` — pre-existing errors in other files (none introduced by this update)
- `npm test` — header invariant tests updated to v1.2.1 and pass; 14 `dataset.calibration.test.ts` score-range failures are pre-existing (confirmed on base branch)
- `npm run typecheck` — see PR description
- `npm run build` — see PR description

---

## v1.2.0 — 2026-07-12

Major product-quality release: full redesign, adaptive prompt-refinement engine, and a verified model catalog.

### Added
- **Adaptive refinement pipeline** (`lib/refine/`): strategy router (15 strategies — from `message_polish` to `agent_workflow` and `data_schema`), complexity classifier, protected-literal extraction, es/en language detection, deliberate input budgeting for long prompts (head + explicit requirements + tail are preserved; never blind truncation), Zod-validated LLM contract, post-generation quality gate, one bounded repair attempt, and typed fallback reasons for every external failure class.
- **Theme system** with four themes — Day, Dusk, Night, Paper — built on semantic CSS tokens (`canvas/surface/line/ink/accent/state`) adapted from an internal reference architecture. System preference respected; selection persists; no hydration flash; WCAG AA contrast verified per theme.
- **Improved/Original comparison** on the result panel, plus a concise "What changed" summary with key improvements, assumptions, and follow-up questions when the adaptive engine ran.
- **Verified model registry**: every entry carries `status` (stable/preview/legacy/deprecated), `verifiedAt` (2026-07-12), `sourceUrl` (official provider docs), `apiModelId`, `replacementId`, and a single explicit default per target. New: GPT-5.6 (Sol/Terra/Luna), Claude Sonnet 5 + Haiku 4.5, Gemini 3.1 Pro + 3.1 Flash-Lite, Grok 4.5, Kimi K2.6, Sonar + Sonar Deep Research.
- **Golden evaluation dataset** (17 EN/ES cases) asserting structural invariants: strategy routing, protected-literal & language preservation, non-bloat growth caps, idempotency.
- Version-consistency and EN/ES dictionary-parity test suites; `npm run typecheck` script.

### Changed
- **Full redesign**: self-hosted typography (Space Grotesk / Inter / JetBrains Mono — no Google Fonts fetch at build), calm theme-aware ambient background (the neon orbs are gone), semantic-token component primitives, monospace prompt blocks, staggered result reveal, and meaningful processing states instead of a static spinner.
- **Simple prompts no longer receive the full GOAL/OUTPUT/CONSTRAINTS scaffold** — the deterministic builder is complexity-aware and keeps short requests natural (header + guidance + task).
- The engine detects the real task even under the default "text" purpose (a JSON-extraction or debugging prompt typed as "text" is scored and structured as what it is).
- `PromptBox` and `ResultsPanel` decomposed into focused feature modules (`components/analyzer/*`, `components/results/*`); analyze requests are supersede-safe (in-flight fetch aborted on reset/resubmit) and prompt text survives recoverable errors.
- Legacy model aliases (GPT-4o, Claude Sonnet/Opus/Haiku generics, Gemini Pro/Flash generics, Grok legacy, `deepseek-chat`, `kimi`, Llama 3 70B) are retained but no longer selectable; DeepSeek deprecates `deepseek-chat` on 2026-07-24.

### Fixed
- **Scoring under-rated well-formed prompts** (14 calibration cases failing since v1.1.x): the extractor stripped OUTPUT FORMAT/CONSTRAINTS sections before feature detection, `texto:`/`text:` input markers never matched due to a dead word-boundary after `:`, the classifier matched `go` inside "Goal:", and verifiability over-weighted conversational tasks. All 14 cases now pass without loosening the dataset.
- Five `*.spec.ts` test suites existed but were never executed (vitest include pattern); they now run, and the empty telemetry spec is a real sanitization suite.
- URL prefill silently dropped `translation`/`summarization` purposes; Perplexity was missing from the SEO prefill target type.

### Accessibility
- Full keyboard navigation with a single consistent focus treatment; menus close on Escape and restore focus; screen-reader announcements for analysis completion and copy confirmation; `prefers-reduced-motion` drops movement while keeping opacity cues; AA contrast validated across all four themes.

### Performance
- No backdrop blur on nested soft surfaces (the single most expensive compositing cost); GPU-only animations (transform/opacity); fonts subset and self-hosted (~172 KB total).

### Developer experience
- Single domain module (`lib/domain.ts`) for languages, targets, purposes, task types, formats, strategies, and fallback reasons — Zod schemas and UI options derive from it. Lint is now clean repo-wide (was 78 errors). API routes fully typed.

### Migration / environment notes
- No new required environment variables. `GROQ_API_KEY` (optional) enables the adaptive refiner; without it Promptea uses the deterministic engine, now clearly indicated in the UI. `GROQ_MODEL` still overrides the refiner model.

---

## v1.1.6 — 2026-07-09

### Added
- New guide: **Prompts for DeepSeek** (`/guides/deepseek-prompt-guide`) — how to get precise output for code tasks with strict constraints, JSON extraction with schema adherence, and multi-step analytical reasoning. Templates: code task with constraints and analytical reasoning with explicit steps.
- New guide: **Few-shot prompting** (`/guides/few-shot-prompting`) — when examples outperform verbal instructions, how to format input/output pairs effectively, diversity requirements, and delimiter conventions. Templates: text classification with examples and style rewriting with examples.
- New guide: **Prompt quality scoring** (`/guides/prompt-quality-scoring`) — five-dimension self-evaluation framework (goal clarity, context completeness, output format, constraint coverage, edge case handling), common patterns that lower scores. Templates: self-review checklist prompt and rapid prompt debug.

### Improved
- **Changelog page SEO metadata**: added `generateMetadata` export to `app/[lang]/changelog/page.tsx` — the page now has its own localized title ("Changelog" / "Historial de versiones"), description, and canonical URL instead of inheriting the generic app title. Minor but improves discoverability in search.
- **Guides index page SEO description** updated to mention DeepSeek, few-shot prompting, and prompt scoring alongside the existing catalog entries.
- Optimized prompt header updated to `PROMPTEA: v1.1.6`.

### Validated
- `npm run lint` — pre-existing errors in other files (none introduced by this update)
- `npm test` — header invariant tests updated to v1.1.6 and pass; 14 `dataset.calibration.test.ts` score-range failures are pre-existing (confirmed on base branch)
- `npm run build` — see PR description

---

## v1.1.5 — 2026-07-02

### Added
- New guide: **Prompts for Gemini** (`/guides/gemini-prompt-guide`) — format control with visible output templates, grounded Q&A (source-only answers), and how to prevent verbosity. Two ready-to-use templates: structured analysis with format template, and grounded Q&A.
- New guide: **Prompts for Grok** (`/guides/grok-prompt-guide`) — how to get direct, high-signal responses, using real-time context awareness, and quick structured comparisons. Two templates: direct opinion with trade-offs, and structured comparison.
- New guide: **AI prompt templates for business** (`/guides/ai-prompt-templates-for-business`) — ready-to-use templates for project status reports and decision memos with criteria, covering audience framing, format constraints, and tone guidance for business workflows.

### Improved
- **Guides index page SEO description** updated to reflect the full current guide catalog — now mentions ChatGPT, Claude, Gemini, Grok, role prompting, and business workflows (previously listed only 3 categories from the initial release).
- Optimized prompt header updated to `PROMPTEA: v1.1.5`.

### Validated
- `npm run lint` — pre-existing errors in other files (none introduced by this update)
- `npm test` — header invariant tests updated to v1.1.5 and pass; 14 `dataset.calibration.test.ts` score-range failures are pre-existing (confirmed on base branch)
- `npm run build` — see PR description

---

## v1.1.4 — 2026-06-24

### Added
- New guide: **Role prompting** (`/guides/role-prompting`) — how to assign expert personas for better AI outputs. Covers when roles help, how to structure them, and includes two templates: a domain expert advisor and a rigorous peer reviewer.
- New guide: **ChatGPT prompts for work** (`/guides/chatgpt-prompts-for-work`) — reusable templates for professional email drafts and executive report summaries. Includes format constraints and tone guidance.
- New guide: **Prompts for Claude** (`/guides/claude-prompt-guide`) — how to take advantage of Claude's XML tag support, extended context window, and structured reasoning. Templates for document Q&A with citations and competing-viewpoints analysis.

### Fixed
- **Guides index page localization**: the "Start here" section heading was hardcoded in English for both locales; it now reads "Por dónde empezar" in Spanish.

### Improved
- Optimized prompt header updated to `PROMPTEA: v1.1.4`.

### Validated
- `npm run lint` — pre-existing errors in other files (none introduced by this update)
- `npm test` — 61/75 tests pass; 14 `dataset.calibration.test.ts` score-range failures are pre-existing (confirmed on base branch); header invariant tests updated to v1.1.4 and pass
- `npm run build` — see PR description

---

## v1.1.3 — 2026-06-17

### Added
- Updated model registry with the latest frontier models from OpenRouter:
  - **OpenAI**: GPT-5.5, GPT-5.5 Pro (added alongside existing GPT-4.1, GPT-4o, o3)
  - **Anthropic**: Claude Fable 5, Claude Opus 4.8 (added alongside existing Sonnet, Opus, Haiku)
  - **Google**: Gemini 3.5 Flash (added alongside existing Gemini Pro, Flash)
  - **xAI**: Grok 4.3, Grok Build 0.1 (added alongside existing Grok)
  - **DeepSeek**: DeepSeek V4 Pro, DeepSeek V4 Flash (added alongside existing DeepSeek Chat)
  - **Perplexity** *(new provider)*: Sonar Pro, Sonar Reasoning Pro — with full target support, engine hints, and UI grouping
- Added `openRouterId` field to `ModelEntry` for new models to make OpenRouter IDs explicit
- Added `"search"` strength tag for search-augmented models (Perplexity Sonar)
- Groq adaptive prompt layer: when `GROQ_API_KEY` is set server-side, the `/api/analyze` endpoint refines the deterministic optimized prompt using Groq LLM. The Promptea header (`PROMPTEA: v1.1.3 / MODEL / PURPOSE / TASK_TYPE`) is always preserved and repaired if Groq removes it. Falls back transparently to the deterministic prompt on any error, timeout, invalid JSON, or missing key — no user-facing crash.
- Optimized prompt header now uses `v1.1.3` (`PROMPTEA: v1.1.3`)
- New env variables: `GROQ_API_KEY` (server-only, enables adaptive layer) and optional `GROQ_MODEL` (override inference model, defaults to `llama-3.3-70b-versatile`)

### Fixed
- **"Probar este prompt" / "Try this prompt" locked-state bug**: the `promptea:set-prompt` event handler in `PromptBox` now uses a `lockedRef` to guard against stale closures. The handler silently ignores the event while a result is shown, analysis is pending, or files are being read — preventing `setResult(null)` from resetting state unexpectedly. `PromptOfTheDay` now also hides its CTA button while the analyzer is locked, via a new `promptea:locked-change` broadcast event from `PromptBox`.

### Improved
- Engine version bumped to reflect new prompt scaffold version (`PROMPTEA: v1.1.3`)
- Adaptive prompt metadata (`adaptiveEngine`, `adaptiveFallback`, `adaptiveReason`) included in analyze response for observability

### Validated
- `npm run lint` — passes
- `npm run build` — passes
- `npm test` — all existing tests pass; new tests added for model registry, header invariant, and Groq fallback behavior

---

## v1.1.2 — 2026-05-31

### Fixed
- Removed an internal SEO/developer note ("To speed up indexing") from the public Guides page; moved into a code comment.
- Improved modal and popover accessibility: all dialogs now trap Tab/Shift+Tab focus, return focus to the trigger on close, and Escape closes them reliably.
- Fixed unclear enabled/disabled visual states in the analyzer form — the Analyze button now shows clearly reduced opacity when incomplete and full contrast when ready.
- Improved selected prompt type contrast in both light and dark themes; active pill now uses a solid filled background with contrasting text.
- Improved footer accessibility: removed literal `|` pipe separators (now replaced with CSS gap), added a proper `<nav>` landmark, and fixed copyright to read naturally (© year · designed and developed by eterlab).

### Improved
- Added a persistent Promptea wordmark and top navigation header across all public pages, with links to Analyzer, Prompts, Guides, Models, and Glossary. Existing language and theme toggles preserved.
- Reordered the analyzer form flow so prompt type is selected before writing or attaching files (1. Choose AI → 2. Choose type → 3. Write prompt → 4. Attach files → 5. Choose format → 6. Analyze).
- Made "How this works" more discoverable: trigger is now a visible badge/pill with copy "New? See how it works →" / "¿Nuevo? Mirá cómo funciona →".
- Moved analysis helpfulness feedback (Yes/No) below the full result content — after score, issues, recommendations, and optimized prompt — so users have seen the result before rating it.
- Added a live word and approximate token counter near the textarea that updates as users type.
- Added a "Try an example →" helper button near the textarea that prefills a useful example prompt with compatible type and model, guarding against overwriting existing text.
- Preserved analyzer form state (prompt, type, model, format) across language switches using sessionStorage.
- Added prompt count badges (e.g. "6 prompts") to prompt pack category cards.
- Added an "Open Analyzer →" / "Abrir analizador →" CTA near the breadcrumb on all prompt pack subpages.
- Improved optimized prompt output: added an explanatory note about header lines, increased max height, and added a temporary "Copied!" / "¡Copiado!" confirmation with checkmark icon on the copy button.
- Added qualitative score labels next to the quality ring: Weak/Débil (0–30), Fair/Regular (31–60), Good/Bueno (61–85), Excellent/Excelente (86–100).
- Improved Checklist/JSON segmented control: selected state uses `font-semibold` for additional non-color contrast cue; Escape/outside-click close behavior on the format explain popover improved via shared focus trap hook.
- Updated visible version from v1.1.1 to v1.1.2.

---

## v1.1.1

Previous release. See git history for details.
