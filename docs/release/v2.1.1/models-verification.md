# v2.1.1: model registry verification (2026-12-15)

Lifecycle pass of `lib/models.ts` against each provider's own pages, read on
2026-12-15. Only first-party pages count. Where a page does not answer, the
entry keeps its earlier `verifiedAt` and is listed under "Not verifiable".

This pass changes status and dates. It does **not** add new models: each new
entry needs its capabilities, prompting profile and four-language notes taken
from the provider's model page and prompting guide, which is a pass of its own
(see "New models found, not added").

## Pages read

| Provider | Pages |
|---|---|
| OpenAI | developers.openai.com/api/docs/models, /api/docs/deprecations (the tail of the deprecations page was only available as a summary), /api/docs/models/gpt-6-astra, /api/docs/models/gpt-6.1-sol |
| Anthropic | platform.claude.com/docs/en/models/overview, /docs/en/about-claude/model-deprecations |
| Google | aistudio.google.com/docs/models, /docs/deprecations and five per-model pages (ai.google.dev redirects there) |
| xAI | docs.grok.com/developers/models (docs.x.ai redirects there), /developers/models/grok-4.7 |
| DeepSeek | api-docs.deepseek.com/quick_start/pricing, /updates |
| Perplexity | docs.perplexity.ai/docs/agent-api/presets, /docs/sonar/models |
| Moonshot | platform.kimi.ai/docs/models, /docs/guide/kimi-k3-1-pro-quickstart |
| Alibaba | alibabacloud.com/help/en/model-studio/models, /qwen3-8-max, /qwen4-max |
| Z.ai | docs.z.ai/guides/overview/overview, /guides/llm/glm-5.3, /guides/llm/glm-5.4 |
| MiniMax | platform.minimax.io/docs/guides/models-intro |
| Volcengine | docs.volcengine.com/docs/82379/1330310, /docs/ark/model-deprecation-notice (both truncated: the first ~40,000 characters were read verbatim) |

## Status changes

| Entry | Before | Now | What the page says |
|---|---|---|---|
| `gemini-4-argon` | stable, selectable | deprecated → `gemini-4-carbon` | Deprecated effective 2026-12-15; no longer selectable in AI Studio; API requests route to Gemini 4 Carbon. No shutdown date. |
| `gemini-3.7-flash` | stable, selectable | legacy → `gemini-3.8-flash` | No longer in AI Studio; the endpoint is not shutting down and routes to Gemini 3.8 Flash. |
| `kimi-k2.6` | stable, selectable | deprecated → `kimi-k3.1-pro` | In Moonshot's "Deprecated Models" table: not available to accounts registered after November 1; deprecation expected in late December 2026. |
| `kimi-k2.7-code` | stable, selectable | deprecated → `kimi-k3.1-pro` | Same wording as Kimi K2.6. |
| `gpt-4.1` | legacy | deprecated → `gpt-6-luna` | Shutdown 2027-01-14, replacement gpt-6-luna (notice of 2026-10-14). |
| `gpt-4o` | legacy | deprecated → `gpt-6-luna` | Shutdown 2027-01-14, replacement gpt-6-luna. |

Selectable models go from 39 to 35.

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

## Not verifiable (date left as it was)

| Entry | Why |
|---|---|
| `gpt-6-sol`, `gpt-5.5`, `gpt-5.5-pro`, `gpt-4o-mini` | Not on the catalog page nor in the part of the deprecations page read verbatim. |
| `gpt-5.6`, `gpt-5.6-terra`, `gpt-5.6-luna` | Appear only as replacement targets on the deprecations page; their own status is not stated. |
| `grok-build-0.1` (selectable) | Not on xAI's models page. |
| `grok-4.5` | In the pricing table, with no current/legacy wording. |
| `qwen3-max` | Not on Alibaba's models page. |
| `minimax-m2.7` | Not on MiniMax's models page. |
| `minimax-m3` (selectable, default) | MiniMax now lists it under "Legacy Models". It stays as is because its replacement, MiniMax-M4, is not in the registry yet: see below. |

Limits the pages do not state: max output for the xAI models, MiniMax models
and `glm-5.3-flash`; context for the Perplexity effort levels.

## New models found, not added

| Provider | Model | What the page gives |
|---|---|---|
| OpenAI | `gpt-6.3-astra` | Catalog flagship. 1.05M context, 128K output. |
| OpenAI | `gpt-6.2-sol` | "Go-to model for everyday work". 1.05M / 128K. |
| OpenAI | `gpt-6.1-terra` | Fast model for visual reasoning and computer use. 1.05M / 128K. |
| Anthropic | `claude-mythos-5-2`, `-5-1`, `-5` | Limited availability (Cyber Verification Program). Not a candidate for the selector. |
| Google | `gemini-4-neon`, `gemini-4-hydrogen` | Released November 2026. 1M context (model cards only). |
| xAI | `grok-4.6`, `grok-4.20-*` | Pricing table only, no status wording. |
| Perplexity | effort level `ultra` | Runs on Claude Opus 5.5, no frozen config. |
| Moonshot | `kimi-k3.1-pro-highspeed` | Same model, about 2 to 3 times the speed. |
| Alibaba | `qwen4-max` | "Latest model". 1M context, 131,072 output (262,144 in thinking mode). |
| Z.ai | `glm-5.4` | "Latest flagship". 1M context, 128K output; text, image, video and file input. |
| MiniMax | `MiniMax-M4`, `MiniMax-M4-Highspeed` | Open-weight multimodal flagship, 1M context. Max output not stated. |
| Volcengine | `doubao-seed-evolving`, `doubao-seed-2-1-pro-260628` | 1024K / 256K and 256K / 256K. |

Recommended next pass: add the new flagships (GPT-6.3 Astra, GPT-6.2 Sol,
Gemini 4 Neon, Qwen4-Max, GLM-5.4, MiniMax-M4), move the defaults where the
provider did, and then mark `minimax-m3` as legacy.
