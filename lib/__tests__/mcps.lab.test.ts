// v2.1.1 — the MCP Lab (/mcps/new): the palette's blocks and the pure logic of
// the canvas (add, merge, move, check, guide, example call). No network, no
// Firestore: everything here runs in the browser in production too.

import { describe, expect, it } from "vitest";

import { LANGS } from "@/lib/domain";
import { BLOCKS, blockNote, blockTool, guessKind, isBlockKind, uniqueToolName } from "@/lib/mcps/creator/blocks";
import { finishPrompt, generateProject, stubAnswer } from "@/lib/mcps/creator/generate";
import { addBlock, checkDraft, EMPTY_DRAFT, envName, exampleArgs, GUIDE_STEPS, guideStep, mergeEnv, mergeSuggestion, moveTool, type Draft } from "@/lib/mcps/creator/lab";
import { BLOCK_KINDS, CREATOR_LIMITS, CreatorToolSchema, EXAMPLE_SPEC } from "@/lib/mcps/creator/spec";
import { LAB } from "@/components/mcps/lab/labCopy";

const named: Draft = { ...EMPTY_DRAFT, name: "notes-mcp", description: "Reads notes." };
const add = (d: Draft, kind: (typeof BLOCK_KINDS)[number]) => addBlock(d, kind, "en")!.draft;

describe("blocks", () => {
  it("has one definition per kind, with copy in the four languages", () => {
    expect(Object.keys(BLOCKS).sort()).toEqual([...BLOCK_KINDS].sort());
    for (const kind of BLOCK_KINDS) {
      const b = BLOCKS[kind];
      for (const lang of LANGS) {
        expect(b.label[lang], `${kind} label ${lang}`).toBeTruthy();
        expect(b.blurb[lang], `${kind} blurb ${lang}`).toBeTruthy();
        if (kind !== "custom") expect(b.note[lang], `${kind} note ${lang}`).toBeTruthy();
      }
    }
  });

  it("every block but the blank one starts as a tool the schema accepts, in every language", () => {
    for (const kind of BLOCK_KINDS) {
      if (kind === "custom") continue;
      for (const lang of LANGS) {
        const parsed = CreatorToolSchema.safeParse(blockTool(kind, lang));
        expect(parsed.success, `${kind} ${lang}: ${parsed.success ? "" : parsed.error.message}`).toBe(true);
      }
    }
  });

  it("blocks that write are not marked read-only", () => {
    expect(BLOCKS.write_file.tool.readOnly).toBe(false);
    expect(BLOCKS.notify.tool.readOnly).toBe(false);
    expect(BLOCKS.read_file.tool.readOnly).toBe(true);
  });

  it("gives a second copy of a block the next free name", () => {
    expect(uniqueToolName("read_file", [])).toBe("read_file");
    expect(uniqueToolName("read_file", ["read_file"])).toBe("read_file_2");
    expect(uniqueToolName("read_file", ["read_file", "read_file_2"])).toBe("read_file_3");
    expect(uniqueToolName("a".repeat(48), ["a".repeat(48)]).length).toBeLessThanOrEqual(48);
  });

  it("guesses an icon for a tool with no kind", () => {
    expect(guessKind("search_notes")).toBe("search");
    expect(guessKind("write_file")).toBe("write_file");
    expect(guessKind("send_email")).toBe("notify");
    expect(guessKind("get_forecast")).toBe("call_api");
    expect(guessKind("zzz")).toBe("custom");
    expect(isBlockKind("search")).toBe(true);
    expect(isBlockKind("nope")).toBe(false);
  });

  it("has no note for a tool without a kind", () => {
    expect(blockNote(undefined, "es")).toBe("");
  });
});

describe("canvas", () => {
  it("adds a block at the end or at a position, with its environment variables", () => {
    const one = addBlock(named, "read_file", "es")!;
    expect(one.index).toBe(0);
    expect(one.row.fromBlock).toBe(true);
    expect(one.draft.env).toEqual(BLOCKS.read_file.env);
    const two = addBlock(one.draft, "call_api", "es", 0)!;
    expect(two.draft.tools.map((t) => t.name)).toEqual(["call_api", "read_file"]);
    const three = addBlock(two.draft, "read_file", "es", 99)!;
    expect(three.draft.tools.map((t) => t.name)).toEqual(["call_api", "read_file", "read_file_2"]);
    expect(three.draft.env.filter((e) => e === BLOCKS.read_file.env[0]).length).toBeLessThanOrEqual(1);
  });

  it("refuses a block once the canvas is full", () => {
    let d = named;
    for (let i = 0; i < CREATOR_LIMITS.tools; i++) d = add(d, "search");
    expect(d.tools).toHaveLength(CREATOR_LIMITS.tools);
    expect(addBlock(d, "search", "en")).toBeNull();
    expect(mergeSuggestion(d, EXAMPLE_SPEC).added).toBe(0);
  });

  it("a suggestion is added after what is there and never replaces it", () => {
    const d = add({ ...named, env: ["MY_KEY"] }, "search");
    const merged = mergeSuggestion(d, EXAMPLE_SPEC);
    expect(merged.added).toBe(EXAMPLE_SPEC.tools.length);
    expect(merged.draft.name).toBe("notes-mcp");
    expect(merged.draft.description).toBe("Reads notes.");
    expect(merged.draft.tools[0]!.name).toBe("search");
    expect(merged.draft.env[0]).toBe("MY_KEY");
    const again = mergeSuggestion(merged.draft, EXAMPLE_SPEC);
    expect(new Set(again.draft.tools.map((t) => t.name)).size).toBe(again.draft.tools.length);
  });

  it("an empty draft takes the suggestion's name and description", () => {
    const merged = mergeSuggestion(EMPTY_DRAFT, EXAMPLE_SPEC);
    expect(merged.draft.name).toBe(EXAMPLE_SPEC.name);
    expect(checkDraft(merged.draft).spec).not.toBeNull();
  });

  it("moves a block and ignores a move that goes nowhere", () => {
    const d = add(add(add(named, "search"), "call_api"), "notify");
    expect(moveTool(d, 0, 2).tools.map((t) => t.kind)).toEqual(["call_api", "notify", "search"]);
    expect(moveTool(d, 1, 1)).toBe(d);
    expect(moveTool(d, 0, 9)).toBe(d);
    expect(moveTool(d, -1, 0)).toBe(d);
  });

  it("cleans environment variable names", () => {
    expect(envName(" api key ")).toBe("API_KEY");
    expect(envName("1abc")).toBe("ABC");
    expect(envName("---")).toBe("");
    expect(mergeEnv(["A"], ["A", "B", ""])).toEqual(["A", "B"]);
  });
});

describe("checkDraft", () => {
  it("lists what an empty canvas is missing, in order", () => {
    expect(checkDraft(EMPTY_DRAFT)).toEqual({ spec: null, issues: [{ id: "name" }, { id: "description" }, { id: "tools" }] });
  });

  it("is valid with a name, a description and one block, and keeps the block's kind", () => {
    const { spec, issues } = checkDraft(add(named, "fetch_page"));
    expect(issues).toEqual([]);
    expect(spec?.tools[0]?.kind).toBe("fetch_page");
  });

  it("points at the block and the field", () => {
    const d = add(add(named, "search"), "custom");
    const ids = checkDraft(d).issues.map((i) => i.id);
    expect(ids.every((id) => id.startsWith("tools.1."))).toBe(true);
    expect(ids).toContain("tools.1.description");
  });

  it("marks every copy of a repeated name", () => {
    const d = add(add(named, "search"), "call_api");
    const same: Draft = { ...d, tools: d.tools.map((t) => ({ ...t, name: "same_name" })) };
    expect(checkDraft(same).issues.map((i) => i.id)).toEqual(["tools.0.name", "tools.1.name"]);
  });

  it("marks a parameter with no name", () => {
    const d = add(named, "search");
    const broken: Draft = { ...d, tools: [{ ...d.tools[0]!, params: d.tools[0]!.params.map((p, i) => (i === 0 ? { ...p, name: "" } : p)) }] };
    const out = checkDraft(broken);
    expect(out.spec).toBeNull();
    expect(out.issues[0]).toEqual({ id: "tools.0.params.0", tool: 0, param: 0 });
  });
});

describe("guide", () => {
  it("walks the five steps and ends past the last one", () => {
    const at = (draft: Draft, sawPreview = false, downloaded = false) => guideStep({ draft, valid: checkDraft(draft).spec !== null, sawPreview, downloaded });
    expect(at(EMPTY_DRAFT)).toBe(1);
    expect(at(named)).toBe(2);
    expect(at(add(named, "custom"))).toBe(3);
    const ready = add(named, "search");
    expect(at(ready)).toBe(4);
    expect(at(ready, true)).toBe(5);
    expect(at(ready, true, true)).toBe(GUIDE_STEPS + 1);
  });

  it("has a title and a body for each step in the four languages", () => {
    for (const n of [1, 2, 3, 4, 5] as const) {
      for (const lang of LANGS) {
        expect(LAB[`g${n}`][lang]).toBeTruthy();
        expect(LAB[`g${n}Body`][lang]).toBeTruthy();
      }
    }
  });
});

describe("preview and generated project", () => {
  it("builds an example call with every required parameter", () => {
    for (const kind of BLOCK_KINDS) {
      if (kind === "custom") continue;
      const tool = blockTool(kind, "en");
      const args = exampleArgs(tool);
      for (const p of tool.params.filter((x) => x.required)) expect(args, `${kind}.${p.name}`).toHaveProperty(p.name);
      for (const p of tool.params.filter((x) => x.type === "enum" && x.name in args)) expect(p.values).toContain(args[p.name]);
    }
  });

  it("the simulated answer is the one the generated project gives", () => {
    const spec = checkDraft(add(named, "read_file")).spec!;
    const files = generateProject(spec);
    const all = files.map((f) => f.content).join("\n");
    expect(all).toContain("is not implemented yet. Write its logic in src/tools.ts.");
    expect(stubAnswer("read_file")).toBe("read_file is not implemented yet. Write its logic in src/tools.ts.");
  });

  it("a block's note reaches the code as a comment and the prompt in the page language", () => {
    const spec = checkDraft(addBlock(named, "read_file", "es")!.draft).spec!;
    const tools = generateProject(spec).find((f) => f.path === "src/tools.ts")!.content;
    expect(tools).toContain(`// How: ${BLOCKS.read_file.note.en}`);
    expect(finishPrompt(spec, "es")).toContain(BLOCKS.read_file.note.es);
    expect(finishPrompt(spec, "en")).toContain(BLOCKS.read_file.note.en);
  });

  it("a tool with no kind gets no note", () => {
    const files = generateProject(EXAMPLE_SPEC);
    expect(files.find((f) => f.path === "src/tools.ts")!.content).not.toContain("// How:");
  });
});
