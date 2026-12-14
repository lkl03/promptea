// components/mcps/ShellText.tsx — v2.1.0. A shell command that wraps only at
// its spaces. Browsers may break a line after any hyphen, so on a phone
// "claude mcp add x -- npx" could show "-" at the end of one line and "- npx"
// on the next. Each word is kept whole; a word longer than the line scrolls
// inside its block (.mcp-code has overflow-x: auto). The text is unchanged,
// so selecting and copying it gives the same command.

export function ShellText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\s+)/).map((part, i) =>
        part === "" ? null : /^\s+$/.test(part) ? (
          part
        ) : (
          <span key={i} className="mcp-tok">
            {part}
          </span>
        ),
      )}
    </>
  );
}
