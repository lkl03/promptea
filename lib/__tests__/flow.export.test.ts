// v2.0.0 (Flujo v2) — exports (lib/flow/export/*): the store-only zip, Claude
// Code subagents and command, Codex AGENTS.md + runners, Orca task files,
// slugs, and the setup prompt.

import { describe, expect, test } from "vitest";
import { LANGS, type Lang } from "@/lib/domain";
import { basicDrafts } from "@/lib/flow/basic";
import { normalizePlan } from "@/lib/flow/edit";
import { EXPORT_FORMATS, buildExport, setupPromptFor } from "@/lib/flow/export";
import { checkerName } from "@/lib/flow/export/claudeCode";
import { orcaAgent } from "@/lib/flow/export/orca";
import { EXPORT_COPY } from "@/lib/flow/export/refs";
import { agentName, flowSlug, kebab } from "@/lib/flow/export/slug";
import { crc32, zipStore } from "@/lib/flow/export/zip";
import { cleanDrafts } from "@/lib/flow/layout";
import { placeholderPattern } from "@/lib/flow/placeholder";
import { assembleSteps } from "@/lib/flow/route";
import type { FlowPlan } from "@/lib/flow/types";

const TASKS: Record<Lang, string> = {
  es: "Agregar inicio de sesión con Google a mi app de Next.js y cubrirlo con tests",
  en: "Add Google sign-in to my Next.js app and cover it with tests",
  pt: "Adicionar login com Google ao meu app Next.js e cobrir com testes",
  zh: "给我的Next.js应用加上Google登录并编写测试",
};

function planOf(lang: Lang, family: "code" | "writing" = "code"): FlowPlan {
  const task = TASKS[lang];
  const drafts = cleanDrafts(basicDrafts(task, lang, family))!;
  const { steps, levels } = assembleSteps(drafts, lang, task, "basic");
  return normalizePlan({ v: 2, lang, task, summary: "S", steps, levels, source: "basic" });
}

// ── A tiny ZIP reader for the round trip ────────────────────────────────────

function readZip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = bytes.length - 22;
  expect(view.getUint32(eocd, true)).toBe(0x06054b50);
  const count = view.getUint16(eocd + 10, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const files: Array<{ path: string; content: string; crc: number; flags: number }> = [];
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(p, true)).toBe(0x02014b50);
    const flags = view.getUint16(p + 8, true);
    const crc = view.getUint32(p + 16, true);
    const size = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const path = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    const localName = view.getUint16(local + 26, true);
    const localExtra = view.getUint16(local + 28, true);
    const start = local + 30 + localName + localExtra;
    const data = bytes.subarray(start, start + size);
    expect(crc32(data)).toBe(crc);
    files.push({ path, content: dec.decode(data), crc, flags });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return { count, files };
}

const frontmatter = (text: string): Record<string, string> => {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  expect(m).not.toBeNull();
  return Object.fromEntries(
    m![1]!
      .split("\n")
      .map((line) => line.split(/:\s([\s\S]*)/))
      .map(([k, v]) => [k!.trim(), (v ?? "").trim()])
  );
};

describe("zip", () => {
  test("crc32 test vectors", () => {
    const enc = new TextEncoder();
    expect(crc32(enc.encode(""))).toBe(0);
    expect(crc32(enc.encode("123456789"))).toBe(0xcbf43926);
  });

  test("deterministic bytes and a readable archive (UTF-8 names)", () => {
    const files = [
      { path: "a.txt", content: "hello" },
      { path: "dir/ñandú-流程.md", content: "# título\n流程" },
    ];
    const a = zipStore(files);
    const b = zipStore(files);
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    const read = readZip(a);
    expect(read.count).toBe(2);
    expect(read.files.map((f) => [f.path, f.content])).toEqual(files.map((f) => [f.path, f.content]));
    expect(read.files.every((f) => (f.flags & 0x0800) !== 0)).toBe(true);
  });
});

describe("slugs", () => {
  test("kebab folds accents and trims", () => {
    expect(kebab("  Agregá   inicio de sesión!! ", 40)).toBe("agrega-inicio-de-sesion");
  });
  test("a cut slug does not end on a connector word", () => {
    expect(flowSlug({ task: "Agregar exportación a CSV a la tabla de pedidos" })).toBe("agregar-exportacion-a-csv");
    expect(flowSlug({ task: "Migrate the billing service to the cloud" })).toBe("migrate-the-billing-service");
    expect(flowSlug({ task: "Add Google sign-in to my Next.js app" })).toBe("add-google-sign-in-to-my-next-js");
  });
  test("a Chinese task falls back to flow-<hash6>, stable", () => {
    const s = flowSlug({ task: "为客户写一份指南" });
    expect(s).toMatch(/^flow-[0-9a-f]{6}$/);
    expect(flowSlug({ task: "为客户写一份指南" })).toBe(s);
    expect(flowSlug({ task: "另一项任务" })).not.toBe(s);
  });
});

describe.each(LANGS)("exports (%s)", (lang) => {
  const plan = planOf(lang);
  const slug = flowSlug(plan);

  test("Claude Code: one valid subagent per step, a checker and the command", () => {
    const exp = buildExport(plan, "claude-code", "# md");
    const agents = exp.files.filter((f) => f.path.startsWith(".claude/agents/"));
    expect(agents).toHaveLength(plan.steps.length + 1);
    const names = agents.map((f) => frontmatter(f.content).name!);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(n).toMatch(/^[a-z0-9-]{1,64}$/);
    for (const s of plan.steps) expect(exp.files.some((f) => f.path === `.claude/agents/${agentName(slug, s)}.md`)).toBe(true);
    expect(names).toContain(checkerName(slug));
    for (const f of agents) {
      const fm = frontmatter(f.content);
      expect(fm.description!.startsWith('"')).toBe(true);
      expect(fm.model).toBe("inherit");
      // No raw placeholder left for the worker: it reads the coordinator's hand-off.
      expect(f.content.match(placeholderPattern(lang))).toBeNull();
    }
    const command = exp.files.find((f) => f.path === `.claude/commands/${slug}.md`)!;
    expect(command.content).toContain("$ARGUMENTS");
    expect(frontmatter(command.content).description).toBeTruthy();
    for (const s of plan.steps) expect(command.content).toContain(agentName(slug, s));
    expect(exp.files.some((f) => f.path.endsWith("/FLOW.md"))).toBe(true);
    expect(exp.files.some((f) => f.path.endsWith("/flow.json"))).toBe(true);
    expect(exp.zipName).toBe(`promptea-flow-${slug}.zip`);
  });

  test("Codex: AGENTS.md section between markers, prompt files, runners row by row", () => {
    const exp = buildExport(plan, "codex", "# md");
    const agents = exp.files.find((f) => f.path === `.promptea/flows/${slug}/AGENTS.section.md`)!;
    expect(agents.content).toContain(`<!-- promptea-flow:${slug} start -->`);
    expect(agents.content).toContain(`<!-- promptea-flow:${slug} end -->`);
    const sh = exp.files.find((f) => f.path.endsWith("/run.sh"))!.content;
    expect(sh).toContain("set -euo pipefail");
    expect(sh).toContain("--full-auto");
    expect(sh).toContain("--read-only");
    // Rows in order, each closed by a wait before the next starts.
    let last = -1;
    plan.levels.forEach((row, r) => {
      const at = sh.indexOf(`# Row ${r + 1}`);
      expect(at).toBeGreaterThan(last);
      for (const id of row) expect(sh.indexOf(`run_step step-${id} `)).toBeGreaterThan(at);
      last = at;
    });
    expect(sh.split("\n").filter((l) => l.includes('wait "$p"')).length).toBeGreaterThanOrEqual(plan.levels.length);
    const ps1 = exp.files.find((f) => f.path.endsWith("/run.ps1"))!.content;
    expect(ps1).toContain("Wait-Job");
    expect(ps1).toContain("\r\n");
    expect(ps1.replace(/\r\n/g, "")).not.toContain("\n");
    for (const s of plan.steps) expect(exp.files.some((f) => f.path.endsWith(`/step-${s.id}.md`))).toBe(true);
    for (const s of plan.steps.filter((x) => x.gate)) expect(exp.files.some((f) => f.path.endsWith(`/check-${s.id}.md`))).toBe(true);
    expect(exp.zipName).toBe(`promptea-flow-${slug}-codex.zip`);
  });

  test("Orca: a coordinator, a task per step and a check per gate", () => {
    const exp = buildExport(plan, "orca", "# md");
    const coordinator = exp.files.find((f) => f.path.endsWith("/ORCA_COORDINATOR.md"))!.content;
    expect(coordinator).toContain("orca orchestration run-create");
    for (const s of plan.steps) {
      expect(coordinator).toContain(`--agent ${orcaAgent(s)}`);
      expect(exp.files.some((f) => f.path.endsWith(`/tasks/step-${s.id}.md`))).toBe(true);
    }
    const gates = plan.steps.filter((s) => s.gate);
    expect(exp.files.filter((f) => /\/tasks\/check-\d+\.md$/.test(f.path))).toHaveLength(gates.length);
  });

  test("no format writes a root AGENTS.md or CLAUDE.md; Codex's setup prompt appends, never replaces", () => {
    for (const format of EXPORT_FORMATS) {
      const exp = buildExport(plan, format, "# md");
      for (const f of exp.files) expect(["AGENTS.md", "CLAUDE.md"]).not.toContain(f.path);
    }
    const codex = buildExport(plan, "codex", "# md");
    expect(codex.setupPrompt).toContain("AGENTS.section.md");
    expect(codex.setupPrompt).not.toContain("### AGENTS.md\n");
    const appendLine = EXPORT_COPY[lang].setupAppendAgents(`.promptea/flows/${slug}/AGENTS.section.md`);
    expect(codex.setupPrompt.indexOf(appendLine)).toBeGreaterThan(codex.setupPrompt.lastIndexOf("### "));
    expect(buildExport(plan, "claude-code", "# md").setupPrompt).not.toContain("AGENTS.md");
  });

  test("every format zips and round-trips; the setup prompt has every file but flow.json", () => {
    for (const format of EXPORT_FORMATS) {
      const exp = buildExport(plan, format, "# md");
      const read = readZip(zipStore(exp.files));
      expect(read.files.map((f) => f.path)).toEqual(exp.files.map((f) => f.path));
      if (format === "markdown") {
        expect(exp.setupPrompt).toBe("# md");
        continue;
      }
      for (const f of exp.files) {
        if (f.path.endsWith("flow.json")) expect(exp.setupPrompt).not.toContain(`### ${f.path}`);
        else expect(exp.setupPrompt).toContain(`### ${f.path}`);
      }
    }
  });
});

test("orcaAgent: claude for Claude routes, codex otherwise", () => {
  const plan = planOf("en");
  const s = plan.steps[0]!;
  expect(orcaAgent({ route: { ...s.route, target: "claude" } })).toBe("claude");
  expect(orcaAgent({ route: { ...s.route, target: "gpt" } })).toBe("codex");
});

test("setup prompt fences are longer than any backtick run inside", () => {
  const plan = planOf("en");
  const out = setupPromptFor(plan, [{ path: "x.md", content: "a ```` b" }]);
  expect(out).toContain("`````\na ```` b\n`````");
});
