import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // v1.9.2: agent worktrees under .claude/ are other checkouts of this repo (with their own .next).
    ".claude/**",
    // v2.1.0: the promptea-mcp bundles (built from lib/, which is linted at the source).
    "packages/*/dist/**",
    "packages/*/.test-dist-*/**",
  ]),
]);

export default eslintConfig;
