// Căutarea funcției pe grila din 20 august 2026, cu denumirile pe care le scriu oamenii.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cautaFunctii, distanta, radacina } from "../lib/cautare.ts";
import { cheieFoaie, noteDin, numeCurat, studiiInCuvinte, prescurtariDin } from "../lib/denumiri.ts";

const citeste = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const TOATE = citeste("../data/variants/2026-08-20.min.json");
const NOTE = citeste("../data/note-subsol.json");
const extra = (e) =>
  noteDin(e.functie).map((k) => NOTE["2026-08-20"][cheieFoaie(e.sheet)]?.[k] ?? "").filter((t) => /^Se aplic/.test(t)).join(" ");
const cauta = (anexa, text) => cautaFunctii(anexa ? TOATE.filter((e) => e.anexa === anexa) : TOATE, text, extra);

// [sectorul ales, ce scrie omul, ce trebuie să fie primul rezultat]
const CAZURI = [
  ["II", "asistentă medicală", /^Asistent medical/],
  ["II", "asistenta medicala", /^Asistent medical/],
  ["II", "asistente medicale", /^Asistent medical/],
  ["II", "ASISTENT MEDICAL", /^Asistent medical/],
  ["II", "asitenta medicla", /^Asistent medical/],
  ["II", "asistentă medicală generalistă", /^Asistent medical/],
  ["II", "soră medicală", /^Soră medicală/],
  ["II", "doctor", /^Medic /],
  ["II", "doctoriță", /^Medic /],
  ["II", "medic cardiolog", /^Medic /],
  ["II", "medic de familie", /^Medic /],
  ["II", "infirmieră", /^Infirmieră/],
  ["II", "infirmier", /^Infirmieră/],
  ["II", "infirmera", /^Infirmieră/],
  ["II", "brancardieră", /^Brancardier/],
  ["II", "îngrijitoare", /ngrijitoare/],
  ["II", "șofer pe ambulanță", /^(Ambulanţier|Şofer autosanitară)/],
  ["II", "farmacistă", /^Farmacist/],
  ["II", "moașă", /moaşă/],
  ["II", "kinetoterapeută", /kinetoterapeut/],
  ["II", "psiholoagă", /^Psiholog/],
  ["II", "asistentă socială", /^Asistent social/],
  ["II", "asistentă maternală", /^Asistent maternal/],
  ["II", "medic rezidentă", /^Medic rezident/],
  ["II", "registratoare medicală", /registrator medical/],
  ["I", "profesoară", /^Profesor;/],
  ["I", "profă", /^Profesor;/],
  ["I", "profesoara de matematica", /^Profesor;/],
  ["I", "învățătoare", /^Învăţător/],
  ["I", "invatatoare", /^Învăţător/],
  ["I", "educatoare", /educatoare/],
  ["I", "secretară școală", /^Secretar institutie/],
  ["I", "bibliotecară", /^Bibliotecar/],
  ["I", "directoare de școală", /^Director unitate de învăţământ/],
  ["I", "cercetătoare", /^Cercetător/],
  ["I", "lector universitar", /lector universitar/],
  ["VI", "polițistă", /agent de poliţie/],
  ["VI", "soldat", /soldat/],
  ["VIII", "polițist local", /^Polițist local/],
  ["VIII", "femeie de serviciu", /^Îngrijitor/],
  ["VIII", "contabilă", /contabil/],
  ["VIII", "bucătăreasă", /^Bucătar/],
  ["VIII", "juristă", /consilier juridic/i],
  ["VIII", "referentă", /^Referent/],
  ["VIII", "inspectoare", /^Inspector/],
  ["VIII", "paznic", /paznic/],
  ["V", "grefieră", /^Grefier/],
  ["V", "judecătoare", /^Judec/],
  ["III", "muzeografă", /^Muzeograf/],
  ["III", "actriță", /Actor/],
  ["IX", "primăriță", /^Primar/],
  ["", "asistentă medicală", /^Asistent medical/],
];

test(`${CAZURI.length} de denumiri căutate de oameni găsesc funcția potrivită`, () => {
  assert.ok(CAZURI.length >= 30);
  const gresite = [];
  for (const [anexa, text, re] of CAZURI) {
    const prim = cauta(anexa, text).rezultate[0]?.functie ?? "(nimic)";
    if (!re.test(prim)) gresite.push(`${anexa} „${text}" → ${prim}`);
  }
  assert.deepEqual(gresite, []);
});

test("asistentă medicală: apar toate nivelurile de studii, iar cele din spital sunt primele", () => {
  const r = cauta("II", "asistentă medicală").rezultate.slice(0, 12);
  assert.deepEqual([...new Set(r.map((e) => e.studii))].sort(), ["M", "PL", "S", "SSD"]);
  assert.ok(r.every((e) => cheieFoaie(e.sheet) === "II CI 2"));
});

test("feminin, masculin, cu și fără diacritice dau aceleași rezultate", () => {
  const cheie = (t) => cauta("II", t).rezultate.map((e) => `${e.functie}|${e.grad}|${e.studii}`);
  const baza = cheie("asistent medical");
  assert.ok(baza.length > 10);
  for (const t of ["asistentă medicală", "asistenta medicala", "Asistentă  Medicală", "asistenţi medicali", "asistenți medicali"]) {
    assert.deepEqual(cheie(t), baza, t);
  }
});

test("gradul se poate scrie lângă funcție", () => {
  const r = cauta("II", "medic primar").rezultate;
  assert.equal(r[0].grad, "primar");
  assert.match(r[0].functie, /^Medic/);
  assert.equal(cauta("II", "asistentă medicală debutantă").rezultate[0].grad, "debutant");
});

test("denumirile care apar doar în notele de subsol se găsesc", () => {
  assert.match(cauta("II", "dietetician").rezultate[0].functie, /^Asistent medical/);
  assert.match(cauta("II", "asistent medical comunitar").rezultate[0].functie, /^Asistent medical/);
});

test("greșelile corectate și cuvintele necunoscute se spun, nu se ascund", () => {
  assert.equal(cauta("II", "asitenta medicla").corectat, "asistent medical");
  assert.equal(cauta("II", "asistentă medicală").corectat, null);
  assert.deepEqual(cauta("I", "profesoara de matematica").ignorate, ["matematica"]);
  const nimic = cauta("", "xyzzy");
  assert.deepEqual([nimic.rezultate.length, nimic.ignorate], [0, ["xyzzy"]]);
});

test("fără text, lista rămâne întreagă și în ordinea din grilă", () => {
  assert.equal(cauta("", "  ").rezultate.length, TOATE.length);
});

test("radacina și distanta", () => {
  for (const w of ["asistent", "asistentă", "asistente", "asistenți"]) assert.equal(radacina(w), "asistent");
  assert.equal(radacina("medicală"), "medical");
  assert.equal(radacina("medici"), "medic");
  assert.equal(distanta("asitent", "asistent"), 1);
  assert.equal(distanta("medicla", "medical"), 1);
});

test("denumirile curate nu mai au semne de note, iar restul rămâne", () => {
  assert.equal(numeCurat("Asistent medical; tehnician de radiologie; moaşă*3)"), "Asistent medical; tehnician de radiologie; moaşă");
  assert.equal(numeCurat("Şofer autosanitară *9)*10)"), "Şofer autosanitară");
  assert.equal(numeCurat("Director general 1);controlor financiar şef"), "Director general; controlor financiar şef");
  assert.equal(numeCurat("educator puericultor, asistent medical 1*)"), "educator puericultor, asistent medical");
  assert.equal(numeCurat("maestru (categoria I)"), "maestru (categoria I)");
  assert.equal(numeCurat("Primar oras (cu 10.001 pana la 20.000 locuitori)"), "Primar oras (cu 10.001 pana la 20.000 locuitori)");
  for (const v of ["2026-07-17", "2026-08-20"]) {
    for (const e of citeste(`../data/variants/${v}.min.json`)) {
      for (const t of [e.functie, e.grad]) {
        assert.doesNotMatch(numeCurat(t), /\*/, t);
        if (t.trim() && !/^[*\d) ]+$/.test(t)) assert.ok(numeCurat(t).length > 0, t);
      }
    }
  }
});

test("studiile și prescurtările sunt scrise în cuvinte", () => {
  assert.equal(studiiInCuvinte("SSD"), "superioare de scurtă durată");
  assert.equal(studiiInCuvinte("M;G"), "medii sau generale");
  assert.equal(studiiInCuvinte("M, PL"), "medii sau postliceale");
  assert.equal(studiiInCuvinte("S + Licenţă"), "superioare + licenţă");
  assert.equal(studiiInCuvinte(""), "");
  assert.deepEqual(prescurtariDin("Profesor CFM; biolog"), [["CFM", "cultură fizică medicală"]]);
  assert.deepEqual(prescurtariDin("Medic"), []);
});
