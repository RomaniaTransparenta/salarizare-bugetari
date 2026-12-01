// Uneltele MCP (lib/tools.ts) și răspunsul tools/list (app/api/mcp/route.ts), după regulile Claude Connectors
// Directory: fiecare unealtă are titlu și adnotări de doar citire, iar descrierile spun doar ce face unealta și ce
// întoarce (fără trimiteri la alte unelte și fără instrucțiuni pentru model; acestea stau în MCP_INSTRUCTIUNI).
// lib/tools.ts importă cu alias-uri Next (@/…), deci testul citește sursa, nu modulul.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const TOOLS = readFileSync(new URL("../lib/tools.ts", import.meta.url), "utf8");
const ROUTE = readFileSync(new URL("../app/api/mcp/route.ts", import.meta.url), "utf8");
const NUME = ["search_function", "calculate_salary", "list_anexe", "list_variante", "get_gradatii_table", "get_law_article"];

const definitii = TOOLS.slice(TOOLS.indexOf("export const TOOL_DEFINITIONS"));
const blocuri = definitii.split(/\n  \{\n/).slice(1);

test("sunt exact cele 6 unelte", () => {
  assert.deepEqual(blocuri.map((b) => /name: "([a-z_]+)"/.exec(b)?.[1]), NUME);
});

test("fiecare unealtă are titlu și adnotările de doar citire", () => {
  for (const b of blocuri) {
    const nume = /name: "([a-z_]+)"/.exec(b)?.[1];
    const titlu = /title: "([^"]+)"/.exec(b)?.[1];
    assert.ok(titlu && titlu.length > 5, `${nume}: fără titlu`);
    assert.match(b, /annotations: DOAR_CITIRE,/, `${nume}: fără adnotări`);
  }
  const adnotari = /export const DOAR_CITIRE = \{([^}]+)\}/.exec(TOOLS)?.[1] ?? "";
  assert.match(adnotari, /readOnlyHint: true/);
  assert.match(adnotari, /destructiveHint: false/);
  assert.match(adnotari, /idempotentHint: true/);
  assert.match(adnotari, /openWorldHint: false/);
});

test("descrierile nu trimit la alte unelte și nu dau instrucțiuni modelului", () => {
  // tot ce rămâne după ce scoatem numele uneltelor și instrucțiunile serverului: descrieri, parametri, rezultate
  const inceput = TOOLS.indexOf("export const MCP_INSTRUCTIUNI");
  const sfarsit = TOOLS.indexOf(";\n", inceput);
  assert.ok(inceput > 0 && sfarsit > inceput, "lipsește MCP_INSTRUCTIUNI");
  const rest = (TOOLS.slice(0, inceput) + TOOLS.slice(sfarsit)).replace(/name: "[a-z_]+",/g, "");
  for (const n of NUME) assert.ok(!rest.includes(n), `${n} apare într-o descriere sau într-un rezultat`);
  for (const b of blocuri) {
    const desc = /description:\s*"((?:[^"\\]|\\.)*)"/.exec(b)?.[1] ?? "";
    assert.doesNotMatch(desc, /(?<!\p{L})(folosește|apelează|setează|trimite|începe cu|înainte să|spune-i)(?!\p{L})/iu, desc);
  }
});

test("instrucțiunile serverului țin ghidajul mutat din descrieri", () => {
  const instr = TOOLS.slice(TOOLS.indexOf("export const MCP_INSTRUCTIUNI"));
  assert.match(instr, /search_function/);
  assert.match(instr, /coefIncludeVechime=true/);
});

test("tools/list întoarce titlul și adnotările; initialize întoarce instrucțiunile", () => {
  assert.match(ROUTE, /title: t\.title,/);
  assert.match(ROUTE, /annotations: \{ title: t\.title, \.\.\.t\.annotations \}/);
  assert.match(ROUTE, /instructions: MCP_INSTRUCTIUNI/);
});
