# v2.1.2: model registry verification (2026-12-22)

Second December pass of `lib/models.ts`, one week after
[v2.1.1](../v2.1.1/models-verification.md). Only first-party pages count. The
same pass read the API list prices that now live in `lib/modelPrices.ts`; every
price carries its own source link and date.

54 of the 85 entries are dated 2026-12-22. The rest are old or generic entries
whose status did not change and that keep their earlier date.

## Models added

| Entry | Default | Price per 1M tokens (input / cached / output) | Note |
|---|---|---|---|
| `claude-opus-5.6` | Claude | $4 / $0.20 / $20 | Anthropic's docs recommend starting with it. |
| `claude-sonnet-5.6` | no | $2 / $0.10 / $10 | Listed under "Latest models". |
| `gemini-helium` | Gemini | $1.50 / $0.075 / $7.50 | |
| `gpt-6.1-terra` | no | $1 / $0.05 / $5 | Double input and 1.5x output above 272K tokens. |
| `doubao-seed-2.2-turbo` | no | ¥3 / ¥0.15 / ¥15 | Audio input ¥45 / ¥2.25. |

## Status and data changes

| Entry | Change |
|---|---|
| `claude-opus-5.5`, `claude-sonnet-5.5` | Legacy. They resolve to 5.6. |
| Older Claude entries | Their replacement is now 5.6. |
| Doubao 2.1 Lite and Turbo, Qwen3.7 Plus, Qwen3.8 Flash, MiniMax-M4, DeepSeek Flash, DeepSeek V4 Pro | Native search corrected. |
| `glm-5.3-flash` | Structured output corrected. |
| `grok-4.3` | PDF input removed. |
| Perplexity | Its docs now say "effort level" where they said "preset" (fast, low, medium, high, xhigh). Renamed across the site. |

Defaults that did not change: GPT-6.3 Astra, Grok 4.7, Kimi K3.1 Pro, Qwen4 Max,
GLM-5.4, MiniMax-M4 and the rest. xAI and DeepSeek have no API news since
December 15.

## Found and not added

| Model | Why |
|---|---|
| Kimi K3.2 Flash | Announced on 2026-12-22 ([post](https://www.kimi.ai/blog/kimi-k3-2-flash)) and live in Kimi's apps, but not in the API yet. Announced price $0.30 / $0.006 / $1.20. **Check first in the next pass.** |
| gemini-4-hydrogen | Superseded by Gemini Helium. |
| gpt-6.2-astra | Previous Astra version; GPT-6.3 Astra is the default. |
| gpt-6.2-cyber | Needs approved access. |
| gpt-live-1.2, gemini-live-1, gemini-live-duplex-1 | Real-time voice, not text prompts. |
| gemini-decision-2, guardian-1-decider, lyria-4 | Specialised models, not general text prompts. |
| coze-2-2-turbo-261215, doubao-seed-2-1-pro-260628, doubao-seed-evolving | Product, snapshot or rolling ids. |
| MiniMax-M4-Highspeed, kimi-k3.1-pro-highspeed, glm-5.3-flashx | Faster tiers of a model already listed. |
| qwen4-35b-a3b | Open-weights variant. |
| Hydra 1 Flash, Perplexity `ultra` | Engine and mode of the Agent API; the entries follow its effort levels. |
| grok-4.6, grok-4.20-* | Older than the Grok default. |
| "Grok 121626" | Only an EU transparency PDF, no API id. |

## Not confirmed

- Native search on GLM and on MiniMax-M3.1 Flash. They keep their previous value.
- `x.ai/news` answers 403 to automated reads; xAI was checked in its developer docs.
- Perplexity has no price per effort level: it bills the underlying model's
  tokens plus tools. The pricing page says so instead of showing a number.

## Dates to watch

| Date | What happens |
|---|---|
| Late December 2026 | Kimi K2.6 and K2.7 Code: "Deprecation expected". Already deprecated here. |
| 2027-01-01 | Gemini 3.8 Flash and 3.6 Flash double in price. `lib/modelPrices.ts` switches by itself. |
| 2027-01-12 | Gemini 4 cache writes move to 1.25x input. Not in the table, which lists cache reads. |
| 2027-01-14 | OpenAI shuts down GPT-4.1, GPT-4o and GPT-4o mini. Already deprecated here. |
