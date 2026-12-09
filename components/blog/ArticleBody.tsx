// components/blog/ArticleBody.tsx
//
// v1.4.0 — renders an AI Daily article body.
//
// SECURITY: there is deliberately no dangerouslySetInnerHTML anywhere on this
// path. A block carries plain text; parseInline() turns `**bold**` and
// `[label](https://url)` into typed tokens, and every token becomes a real
// React element. React escapes text nodes, so a stored `<script>` renders as
// visible characters instead of executing. Link hrefs are re-validated as
// https inside parseInline — anything else degrades to plain text.

import { Fragment } from "react";

import { parseInline } from "@/lib/blog/render";
import type { Block } from "@/lib/blog/types";

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((token, i) => {
        if (token.kind === "bold") {
          return (
            <strong key={i}>{token.value}</strong>
          );
        }
        if (token.kind === "link") {
          return (
            <a key={i} href={token.href} target="_blank" rel="noopener noreferrer">
              {token.value}
            </a>
          );
        }
        return <Fragment key={i}>{token.value}</Fragment>;
      })}
    </>
  );
}

/**
 * v2.0.0 — plain elements inside `.daily-prose` (app/styles/sections/daily.css):
 * the typography (measure, leading, headings, links, lists, pull quotes) lives
 * in one place instead of opacity utilities on every block.
 */
export default function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="daily-prose">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            return block.level === 2 ? (
              <h2 key={i}>
                <Inline text={block.text} />
              </h2>
            ) : (
              <h3 key={i}>
                <Inline text={block.text} />
              </h3>
            );

          case "list":
            return block.ordered ? (
              <ol key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inline text={item} />
                  </li>
                ))}
              </ol>
            ) : (
              <ul key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inline text={item} />
                  </li>
                ))}
              </ul>
            );

          case "quote":
            return (
              <blockquote key={i}>
                <p>
                  <Inline text={block.text} />
                </p>
                {block.attribution ? <footer>— {block.attribution}</footer> : null}
              </blockquote>
            );

          case "paragraph":
          default:
            return (
              <p key={i}>
                <Inline text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}
