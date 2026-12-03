// lib/flow/export/codex.ts
//
// v2.0.0 (Flujo v2) — the flow for OpenAI Codex: an AGENTS.md SECTION (between
// markers) shipped as .promptea/flows/<slug>/AGENTS.section.md, to append to the
// repo's AGENTS.md; the export never writes a root AGENTS.md, so unzipping it
// or running the setup prompt cannot overwrite the project's own. Then one
// prompt file per step and per gate, and a runner in bash and PowerShell that
// goes row by row: the steps of a row run in parallel (`codex exec … &`, then
// wait), then the gated steps' checks.
//
// Assumptions to re-verify before each release (docs move): `codex exec` is the
// non-interactive mode, `--full-auto` lets it edit the working tree,
// `--sandbox read-only` does not, `--output-last-message <file>` saves the
// final message. Each step prompt ALSO tells the agent to write its answer to
// the out/ file, so the flow works even if that flag changes.

import { coordinatorBrief } from "../brief";
import { buildCheckPrompt } from "../checks";
import type { FlowPlan } from "../types";
import { EXPORT_COPY, checkOutPath, outPath, toFileRefs } from "./refs";
import { taskHead } from "./slug";
import type { ExportFile } from "./index";

export function codexStepPath(slug: string, id: number): string {
  return `.promptea/flows/${slug}/step-${id}.md`;
}
export function codexCheckPath(slug: string, id: number): string {
  return `.promptea/flows/${slug}/check-${id}.md`;
}
/** The AGENTS.md section, next to the flow (never at the repo root). */
export function codexAgentsSectionPath(slug: string): string {
  return `.promptea/flows/${slug}/AGENTS.section.md`;
}

export function agentsSection(plan: FlowPlan, slug: string): string {
  const c = EXPORT_COPY[plan.lang];
  return [
    `<!-- promptea-flow:${slug} start -->`,
    `## ${c.agentsTitle(taskHead(plan.task))}`,
    "",
    c.agentsMerge,
    "",
    coordinatorBrief(plan, "codex", { workerName: (s) => `\`${codexStepPath(slug, s.id)}\`` }),
    "",
    c.agentsFiles,
    c.agentsRun(slug),
    `<!-- promptea-flow:${slug} end -->`,
    "",
  ].join("\n");
}

function runSh(plan: FlowPlan, slug: string): string {
  const dir = `.promptea/flows/${slug}`;
  const lines = [
    "#!/usr/bin/env bash",
    `# Promptea flow "${taskHead(plan.task, 50).replace(/"/g, "'")}" — runs every step with Codex, row by row.`,
    "# Usage: bash run.sh            (Codex may edit the working tree: --full-auto)",
    "#        bash run.sh --read-only (Codex only reads: --sandbox read-only)",
    "set -euo pipefail",
    `DIR="${dir}"`,
    'MODE=(--full-auto)',
    'if [ "${1:-}" = "--read-only" ]; then MODE=(--sandbox read-only); fi',
    'mkdir -p "$DIR/out"',
    "",
    "run_step() {",
    '  codex exec "${MODE[@]}" --output-last-message "$DIR/out/$2.md" "$(cat "$DIR/$1.md")"',
    "}",
    "",
  ];
  const byId = new Map(plan.steps.map((s) => [s.id, s]));
  plan.levels.forEach((row, r) => {
    lines.push(`# Row ${r + 1}`, "pids=()");
    for (const id of row) lines.push(`run_step step-${id} step-${id} & pids+=($!)`);
    lines.push('for p in "${pids[@]}"; do wait "$p"; done');
    const gated = row.filter((id) => byId.get(id)?.gate);
    if (gated.length > 0) {
      lines.push("pids=()");
      for (const id of gated) lines.push(`run_step check-${id} check-${id} & pids+=($!)`);
      lines.push('for p in "${pids[@]}"; do wait "$p"; done');
    }
    lines.push("");
  });
  lines.push('echo "Done. Outputs in $DIR/out"', "");
  return lines.join("\n");
}

function runPs1(plan: FlowPlan, slug: string): string {
  const dir = `.promptea/flows/${slug}`;
  const lines = [
    `# Promptea flow "${taskHead(plan.task, 50).replace(/"/g, "'")}" — runs every step with Codex, row by row.`,
    "# Usage: powershell -ExecutionPolicy Bypass -File run.ps1 [-ReadOnly]",
    "param([switch]$ReadOnly)",
    '$ErrorActionPreference = "Stop"',
    `$Dir = "${dir}"`,
    "$Mode = if ($ReadOnly) { @('--sandbox', 'read-only') } else { @('--full-auto') }",
    'New-Item -ItemType Directory -Force -Path "$Dir/out" | Out-Null',
    "$Root = (Get-Location).Path",
    "",
    "function Start-Step([string]$Name) {",
    "  Start-Job -ArgumentList $Root, $Dir, $Name, (,$Mode) -ScriptBlock {",
    "    param($Root, $Dir, $Name, $Mode)",
    "    Set-Location $Root",
    '    $prompt = Get-Content -Raw -Encoding UTF8 "$Dir/$Name.md"',
    '    & codex exec @Mode --output-last-message "$Dir/out/$Name.md" $prompt',
    "  }",
    "}",
    "",
  ];
  const byId = new Map(plan.steps.map((s) => [s.id, s]));
  plan.levels.forEach((row, r) => {
    lines.push(`# Row ${r + 1}`);
    lines.push(`$jobs = @(${row.map((id) => `(Start-Step 'step-${id}')`).join(", ")})`);
    lines.push("$jobs | Wait-Job | Receive-Job; $jobs | Remove-Job");
    const gated = row.filter((id) => byId.get(id)?.gate);
    if (gated.length > 0) {
      lines.push(`$jobs = @(${gated.map((id) => `(Start-Step 'check-${id}')`).join(", ")})`);
      lines.push("$jobs | Wait-Job | Receive-Job; $jobs | Remove-Job");
    }
    lines.push("");
  });
  lines.push('Write-Host "Done. Outputs in $Dir/out"', "");
  return lines.join("\r\n").replace(/\r?\n/g, "\r\n");
}

export function codexFiles(plan: FlowPlan, slug: string): ExportFile[] {
  const c = EXPORT_COPY[plan.lang];
  const files: ExportFile[] = [{ path: codexAgentsSectionPath(slug), content: agentsSection(plan, slug) }];
  for (const step of plan.steps) {
    files.push({
      path: codexStepPath(slug, step.id),
      content: `${toFileRefs(step.prompt, plan.lang, slug)}\n\n${c.writeTo(outPath(slug, step.id))}\n`,
    });
  }
  for (const step of plan.steps.filter((s) => s.gate)) {
    files.push({
      path: codexCheckPath(slug, step.id),
      content: `${toFileRefs(buildCheckPrompt(step, plan.lang), plan.lang, slug)}\n\n${c.writeTo(checkOutPath(slug, step.id))}\n`,
    });
  }
  files.push({ path: `.promptea/flows/${slug}/run.sh`, content: runSh(plan, slug) });
  files.push({ path: `.promptea/flows/${slug}/run.ps1`, content: runPs1(plan, slug) });
  return files;
}
