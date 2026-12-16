# v2.1.1: model registry verification (2026-12-15)

Lifecycle pass of `lib/models.ts` against each provider's own pages, read on
2026-12-15. Only first-party pages count. It was done in two rounds: the first
changed status and dates; the second added the six new flagships and resolved
every entry the first round could not verify.

## Pages read

| Provider | Pages |
|---|---|
| OpenAI | developers.openai.com/api/docs/models, /api/docs/deprecations, one page per model under /api/docs/models (gpt-6.3-astra, gpt-6.2-sol, gpt-6.1-sol, gpt-6-astra, gpt-6-sol, gpt-5.6 and its Terra and Luna, gpt-5.5, gpt-5.5-pro, gpt-4o-mini), /api/docs/guides/latest-model/gpt-6.3-astra |
| Anthropic | platform.claude.com/docs/en/models/overview, /docs/en/about-claude/model-deprecations |
| Google | aistudio.google.com/docs/models, /docs/deprecations and per-model pages, including gemini-4-neon (ai.google.dev redirects there) |
| xAI | docs.grok.com/developers/models (docs.x.ai redirects there), /developers/models/grok-4.7, /developers/models/grok-4.5, /developers/release-notes |
| DeepSeek | api-docs.deepseek.com/quick_start/pricing, /updates |
| Perplexity | docs.perplexity.ai/docs/agent-api/presets, /docs/sonar/models |
| Moonshot | platform.kimi.ai/docs/models, /docs/guide/kimi-k3-1-pro-quickstart |
| Alibaba | alibabacloud.com/help/en/model-studio/models, /qwen3-8-max, /qwen4-max, and the model deprecation page |
| Z.ai | docs.z.ai/guides/overview/overview, /guides/llm/glm-5.3, /guides/llm/glm-5.4 |
| MiniMax | platform.minimax.io/docs/guides/models-intro, /docs/guides/text-models-matrix, /docs/faq/models |
| Volcengine | docs.volcengine.com/docs/82379/1330310, /docs/ark/model-deprecation-notice (both truncated: the first ~40,000 characters were read verbatim) |

## Models added

| Entry | Default | Limits (context / output) | What the page says |
|---|---|---|---|
| `gpt-6.3-astra` | GPT | 1,050,000 / 128,000 | OpenAI's flagship. Text, image and audio input. Effort from low to max; no `none`. |
| `gpt-6.2-sol` | no | 1,050,000 / 128,000 | "Go-to model for everyday work". Text and image input. Rejects `none`; OpenAI suggests starting at medium. |
| `gemini-4-neon` | no | 1,048,576 / 65,536 | Stable, November 2026. Thinking from low to xhigh, high by default. Paid tier. |
| `qwen4-max` | Qwen | 1,000,000 / 131,072 (262,144 thinking) | Text, image and video. `reasoning_effort` low, high or xhigh. JSON Object and JSON Schema. |
| `glm-5.4` | GLM | 1M / 128K | Latest flagship. Text, image, video and file input. Always reasons. |
| `minimax-m4` | MiniMax | 1M / 256K max (128K default) | Flagship for long-horizon coding. Always reasons, fixed sampling, no JSON mode. |

Gemini's default stays `gemini-3.8-flash`. `gpt-6-astra`, `gpt-6.1-sol`,
`qwen3.8-max` and `glm-5.3` stay selectable.

## Status changes

| Entry | Before | Now | What the page says |
|---|---|---|---|
| `gemini-4-argon` | stable, selectable | deprecated → `gemini-4-carbon` | Deprecated effective 2026-12-15; no longer selectable in AI Studio; API requests route to Gemini 4 Carbon. No shutdown date. |
| `gemini-3.7-flash` | stable, selectable | legacy → `gemini-3.8-flash` | No longer in AI Studio; the endpoint is not shutting down and routes to Gemini 3.8 Flash. |
| `kimi-k2.6` | stable, selectable | deprecated → `kimi-k3.1-pro` | In Moonshot's "Deprecated Models" table: not available to accounts registered after November 1; deprecation expected in late December 2026. |
| `kimi-k2.7-code` | stable, selectable | deprecated → `kimi-k3.1-pro` | Same wording as Kimi K2.6. |
| `gpt-4.1` | legacy | deprecated → `gpt-6-luna` | Shutdown 2027-01-14, replacement gpt-6-luna (notice of 2026-10-14). |
| `gpt-4o` | legacy | deprecated → `gpt-6-luna` | Shutdown 2027-01-14, replacement gpt-6-luna. |

| `gpt-4o-mini` | legacy | deprecated → `gpt-6-luna` | Shutdown 2027-01-14, replacement gpt-6-luna. |
| `grok-build-0.1` | stable, selectable | deprecated → `grok-4.7` | End of life 2026-11-19 (xAI release notes). |
| `minimax-m3` | stable, selectable, default | legacy → `minimax-m4` | Listed under "Legacy Models". |
| `minimax-m2.7` | legacy | deprecated → `minimax-m4` | Closed to new users 2026-10-19, retired 2026-11-18. |
| `qwen3-max` | replacement `qwen3.8-max` | replacement `qwen4-max` | Retired 2026-10-10. |

Selectable models: 38 before, 38 now (six added, six retired).

## Confirmed without changes (`verifiedAt` 2026-12-15)

- OpenAI: `gpt-6-astra`, `gpt-6.1-sol` (their model pages exist and state no
  deprecation, but the catalog page no longer lists them: it shows
  gpt-6.3-astra and gpt-6.1-terra instead), `gpt-6-luna`, `gpt-o3` (shut down
  2026-12-11).
- Anthropic: all ten entries with a dated API id. The four current ones are
  under "Latest models"; the six the registry calls legacy are "Active" for
  Anthropic and simply superseded.
- Google: `gemini-3.8-flash`, `gemini-4-carbon`, `gemini-3.6-flash`,
  `gemini-3.5-flash-lite`, `gemini-3.1-pro` (preview), `gemini-3.5-flash`
  (routes to 3.6 Flash), `gemini-3.1-flash-lite` (Google still calls it stable,
  with an earliest shutdown of 2027-05-07 and 3.5 Flash-Lite as replacement).
- xAI: `grok-4.7`, `grok-4.3` (pricing table only).
- DeepSeek: `deepseek-flash` (now served by DeepSeek-V4.1-Flash-1214),
  `deepseek-v4-pro`, `deepseek-v4-flash` (retired name, still accepted),
  `deepseek-chat`.
- Perplexity: the five effort levels in the registry and the four Sonar ids
  (Sonar Chat Completions ended on 2026-09-27).
- Moonshot: `kimi-k3.1-pro`, `kimi-k3` ("previous-generation flagship").
- Alibaba: `qwen3.8-max` (its own page), `qwen3.7-plus`, `qwen3.8-flash`.
- Z.ai: `glm-5.3`, `glm-5.3-flash`.
- MiniMax: `minimax-m3.1-flash`.
- Volcengine: `doubao-seed-2.1-pro`, `-lite`, `-turbo`, and `doubao-seed-1.6`
  (offline since 2026-09-21).

## Verified on the second round

The first round could not verify these; their own pages or the provider's
deprecation and release-note pages settle them, so none of them is left
unverified. Seven non-selectable entries were not part of either round and keep
their earlier date: `claude-sonnet`, `claude-opus`, `claude-haiku`,
`gemini-pro`, `gemini-flash`, `grok-2` and `llama-3-70b`.

| Entry | Result |
|---|---|
| `gpt-6-sol`, `gpt-5.6`, `gpt-5.6-terra`, `gpt-5.6-luna`, `gpt-5.5`, `gpt-5.5-pro` | Each has a live model page with no deprecation notice. Status unchanged, date updated. |
| `grok-4.5` | Live model page. Status unchanged, date updated. |
| `gpt-4o-mini`, `grok-build-0.1`, `qwen3-max`, `minimax-m2.7`, `minimax-m3` | See "Status changes". |

Limits the pages do not state: max output for the xAI models
and `glm-5.3-flash`; context for the Perplexity effort levels.

## New models found, not added

| Provider | Model | What the page gives |
|---|---|---|
| OpenAI | `gpt-6.1-terra` | Fast model for visual reasoning and computer use. 1.05M / 128K. |
| Anthropic | `claude-mythos-5-2`, `-5-1`, `-5` | Limited availability (Cyber Verification Program). Not a candidate for the selector. |
| Google | `gemini-4-hydrogen` | Released November 2026. 1M context (model card only). |
| xAI | `grok-4.6`, `grok-4.20-*` | Pricing table only, no status wording. |
| Perplexity | effort level `ultra` | Runs on Claude Opus 5.5, no frozen config. |
| Moonshot | `kimi-k3.1-pro-highspeed` | Same model, about 2 to 3 times the speed. |
| MiniMax | `MiniMax-M4-Highspeed` | Same model as MiniMax-M4, about 2 to 3 times the speed. |
| Volcengine | `doubao-seed-evolving`, `doubao-seed-2-1-pro-260628` | 1024K / 256K and 256K / 256K. |

None of these replaces a model in the selector. Next check: before 2027-01-14,
when OpenAI shuts down GPT-4.1, GPT-4o and GPT-4o mini.
