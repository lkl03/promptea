// packages/promptea-mcp/build.mjs — bundles the package from the Promptea repository.
//
// The tools reuse the site's own modules (lib/engine, lib/prompts/packs,
// lib/agentReady), so the package can only be built from inside this repository:
// `npm run mcp:build` at the root, or `node packages/promptea-mcp/build.mjs`.
//
//   dist/index.js  createPrompteaServer() and the lib code it needs, in one ESM file
//   dist/cli.js    the `promptea-mcp` command: stdio, loads ./index.js
//
// The MCP SDK and zod stay external (they are the package's dependencies).
// The build fails if any bundled file comes from node_modules, or if the output
// reads environment variables: the package must not carry configuration or secrets.

import { rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

const EXTERNAL = ["@modelcontextprotocol/server", "@modelcontextprotocol/server/*", "zod"];

/** `@/x` → <repo>/x (the repo's tsconfig alias); `server-only` → nothing (it only guards Next.js client bundles). */
const repoAliases = {
  name: "promptea-repo",
  setup(build) {
    build.onResolve({ filter: /^@\// }, (args) => build.resolve("./" + args.path.slice(2), { kind: args.kind, resolveDir: root }));
    build.onResolve({ filter: /^server-only$/ }, () => ({ path: "server-only", namespace: "empty" }));
    build.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "export {};", loader: "js" }));
  },
};

/** The CLI loads the server from the sibling bundle instead of carrying a second copy. */
const cliToIndex = {
  name: "cli-to-index",
  setup(build) {
    build.onResolve({ filter: /^\.\/server$/ }, () => ({ path: "./index.js", external: true }));
  },
};

const common = { absWorkingDir: root, bundle: true, platform: "node", format: "esm", target: "node20", external: EXTERNAL, legalComments: "eof", logLevel: "warning", metafile: true };

function assertClean(result, label) {
  const inputs = Object.keys(result.metafile.inputs);
  const vendored = inputs.filter((p) => p.includes("node_modules"));
  if (vendored.length) throw new Error(`${label}: bundled third-party code (${vendored.join(", ")}); add it to EXTERNAL and to dependencies`);
  return inputs;
}

export async function buildPackage(outdir = path.join(here, "dist")) {
  await rm(outdir, { recursive: true, force: true });
  const index = await esbuild.build({ ...common, entryPoints: [path.join(here, "src/index.ts")], outfile: path.join(outdir, "index.js"), plugins: [repoAliases], write: false });
  const cli = await esbuild.build({ ...common, entryPoints: [path.join(here, "src/cli.ts")], outfile: path.join(outdir, "cli.js"), plugins: [cliToIndex, repoAliases], banner: { js: "#!/usr/bin/env node" }, write: false });
  const inputs = assertClean(index, "index.js");
  assertClean(cli, "cli.js");
  const files = [...index.outputFiles, ...cli.outputFiles];
  for (const f of files) {
    if (/process\.env\b/.test(f.text)) throw new Error(`${path.basename(f.path)} reads process.env: the package must not depend on environment variables`);
  }
  const { mkdir, writeFile, chmod } = await import("node:fs/promises");
  await mkdir(outdir, { recursive: true });
  for (const f of files) await writeFile(f.path, f.contents);
  await chmod(path.join(outdir, "cli.js"), 0o755);
  return { outdir, inputs: inputs.map((p) => p.replace(/\\/g, "/")), bytes: Object.fromEntries(files.map((f) => [path.basename(f.path), f.contents.byteLength])) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = await buildPackage(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
  console.log(`promptea-mcp: ${out.inputs.length} modules → ${Object.entries(out.bytes).map(([f, b]) => `${f} ${(b / 1024).toFixed(0)} KB`).join(", ")}`);
}
