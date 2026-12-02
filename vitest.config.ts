import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    // v1.2.0: *.spec.ts files existed but were never picked up by the old
    // "**/*.test.ts" pattern — five suites silently skipped. Include both.
    include: ["**/*.test.ts", "**/*.spec.ts"],
    // v1.9.2: agent worktrees under .claude/ carry their own copy of the repo (and its
    // node_modules); collecting them ran every suite twice plus third-party tests.
    exclude: ["**/node_modules/**", ".next", "dist", "build", ".claude/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
