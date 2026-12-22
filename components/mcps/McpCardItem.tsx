// components/mcps/McpCardItem.tsx — one card of the MCP listing. v2.1.4: on its
// own, for the directory (client) and the community section (server).

import Link from "next/link";

import { pick, PUNCT, type Lang } from "@/lib/domain";
import { compatLevel, MCP_CLIENT_NAMES, type McpCard, type McpClient } from "@/lib/mcps/types";
import { Arrow } from "@/components/prompts/ResourceLinks";
import { MC, MCP_CATEGORY_LABELS } from "./copy";
import { MCP_COMPAT_HINTS, MCP_COMPAT_LABELS } from "./explainCopy";

export default function McpCardItem({
  lang,
  card,
  client,
}: {
  lang: Lang;
  card: McpCard;
  client: McpClient | null;
}) {
  const gap = PUNCT[lang].gap;
  const level = client ? compatLevel(card, client) : null;
  return (
    <li>
      <Link
        href={`/${lang}/mcps/${card.slug}`}
        className="surface rs-card mcp-card"
      >
        <span className="mcp-card-top">
          <span className="mcp-chip">
            {pick(lang, MCP_CATEGORY_LABELS[card.category])}
          </span>
          <span className="mcp-chip" data-kind="transport">
            {card.transport === "http" ? "HTTP" : "stdio"}
          </span>
          {card.verified ? (
            <span className="mcp-verified" title={pick(lang, MC.verifiedHint)}>
              <svg
                viewBox="0 0 16 16"
                width="12"
                height="12"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8.5l3 3 6-7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {pick(lang, MC.verified)}
            </span>
          ) : (
            <span className="mcp-chip" data-kind="community">
              {pick(lang, MC.community)}
            </span>
          )}
        </span>
        <span className="rs-card-title">{card.name}</span>
        <span className="mcp-card-author">
          {pick(lang, MC.by)}
          {gap}
          {card.author}
        </span>
        <span className="rs-card-desc mcp-card-desc">{card.description}</span>
        {client && level ? (
          <span className="mcp-compat-row">
            <span
              className="mcp-compat"
              data-level={level}
              title={pick(lang, MCP_COMPAT_HINTS[level])}
            >
              {MCP_CLIENT_NAMES[client]}
              {PUNCT[lang].colon}
              {pick(lang, MCP_COMPAT_LABELS[level])}
            </span>
          </span>
        ) : null}
        <span className="rs-card-go">
          {card.toolCount}
          {gap}
          {pick(lang, card.toolCount === 1 ? MC.tool : MC.tools)}
          <span aria-hidden="true">·</span>
          {pick(lang, MC.viewServer)}
          <Arrow />
        </span>
      </Link>
    </li>
  );
}
