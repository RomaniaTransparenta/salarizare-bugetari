// Extrage notele de subsol („*3) Se aplică și funcțiilor de …") din xlsx-urile oficiale din public/sources
// și le scrie în data/note-subsol.json: { variantă: { foaie: { notă: text } } }.
// Rulare: node scripts/note-subsol.mjs
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cheieFoaie, cheieNota } from "../lib/denumiri.ts";

const XLSX = createRequire(import.meta.url)("xlsx");
const dir = new URL("../public/sources/", import.meta.url).pathname;
const FISIERE = {
  "2026-05-25": "Proiect-COEFICIENTI-1-8-MMFTSS-25.05.2026-16.37-.xlsx",
  "2026-07-17": "proiect-coeficienti-16-iulie-2026.xlsx",
  "2026-08-20": "Proiect-COEFICIENTI-1-8-20-august-2026.xlsx",
};
const RE = /^\s*(\*+\s?\d*\s?\)|\*\s?\d+|\d\*?\))\s*(.+)$/s;
const out = {};
for (const [varianta, fisier] of Object.entries(FISIERE)) {
  const wb = XLSX.readFile(dir + fisier);
  out[varianta] = {};
  for (const foaie of wb.SheetNames) {
    const note = {};
    for (const rand of XLSX.utils.sheet_to_json(wb.Sheets[foaie], { header: 1, raw: false })) {
      const pline = rand.filter((x) => x != null && String(x).trim() !== "");
      if (pline.length !== 1) continue;
      const m = RE.exec(String(pline[0]));
      if (m) note[cheieNota(m[1])] ??= m[2].replace(/\s+/g, " ").trim();
    }
    if (Object.keys(note).length) out[varianta][cheieFoaie(foaie)] = note;
  }
}
writeFileSync(new URL("../data/note-subsol.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
