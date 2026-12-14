// packages/promptea-mcp/src/cli.ts — `npx promptea-mcp`: Promptea's tools over stdio.
//
// stdout carries the MCP protocol and nothing else. Console output is sent to
// stderr first, and only then is the server loaded (a dynamic import, so this
// runs before any of its code), so a stray log can never corrupt a message.

for (const level of ["log", "info", "debug", "warn"] as const) {
  console[level] = (...args: unknown[]) => console.error(...args);
}

const { serveStdio } = await import("@modelcontextprotocol/server/stdio");
const { createPrompteaServer } = await import("./server");

const handle = serveStdio(() => createPrompteaServer(), {
  onerror: (err) => console.error("[promptea-mcp]", err.message),
});

const stop = () => {
  void handle.close().finally(() => process.exit(0));
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

export {};
