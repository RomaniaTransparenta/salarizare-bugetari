// Sporurile din sănătate, pe variante de proiect. Cifrele vin din textele legii:
//  - mai: ANEXA-II-Cap-II-…-20-mai-2026.docx (art. 1-3, 7);
//  - iulie: textul citat de Digi24 și Medic24 (linkurile sunt în lib/sporuri-sanatate.ts);
//  - august: Anexa-II-cap-II-20-august-2026.pdf (art. 1-3, 7, 13);
//  - munca de noapte: art. 17 din lege, la fel în toate variantele.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { SPORURI_STANDARD, sporuriPentruAnexa, calcBrut } from "../lib/tax.ts";
import { sporuriPeVarianta, sporuriIncompatibile } from "../lib/sporuri-sanatate.ts";

const MAI = "2026-05-25";
const IULIE = "2026-07-17";
const AUGUST = "2026-08-20";
const lista = (v) => sporuriPentruAnexa("II", sporuriPeVarianta(SPORURI_STANDARD, v));
const spor = (v, id) => lista(v).find((s) => s.id === id);

test("sursa din august e în depozit", () => {
  assert.ok(existsSync(new URL("../public/sources/Anexa-II-cap-II-20-august-2026.pdf", import.meta.url)));
});

test("munca de noapte se poate alege și în sănătate, în toate variantele (art. 17)", () => {
  for (const v of [MAI, IULIE, AUGUST]) {
    const n = spor(v, "noapte");
    assert.ok(n, v);
    assert.equal(n.valoare, 25);
    assert.equal(n.inclusInPlafon20, false);
  }
});

test("sporul de ture se dă în locul celui de noapte, nu pe lângă el (Anexa II art. 1)", () => {
  for (const v of [MAI, IULIE, AUGUST]) {
    assert.deepEqual(sporuriIncompatibile(lista(v), "noapte"), ["tura-sanatate"]);
    assert.deepEqual(sporuriIncompatibile(lista(v), "tura-sanatate"), ["noapte"]);
  }
});

test("procentele pe variante: ture, weekend, gărzi", () => {
  const asteptat = {
    [MAI]: { "tura-sanatate": 10, "weekend-sanatate": 10, "garzi-medic": 100, "garzi-weekend-sanatate": 110, "garda-domiciliu-sanatate": 15 },
    [IULIE]: { "tura-sanatate": 15, "weekend-sanatate": 30, "garzi-medic": 100, "garzi-weekend-sanatate": 120, "garda-domiciliu-sanatate": 40, "garzi-monitorizare-sanatate": 75, "garzi-monitorizare-weekend-sanatate": 100 },
    [AUGUST]: { "tura-sanatate": 15, "weekend-sanatate": 40, "garzi-medic": 100, "garzi-weekend-sanatate": 130, "garda-domiciliu-sanatate": 40, "garzi-monitorizare-sanatate": 75, "garzi-monitorizare-weekend-sanatate": 100 },
  };
  for (const [v, m] of Object.entries(asteptat)) {
    for (const [id, p] of Object.entries(m)) assert.equal(spor(v, id)?.valoare, p, `${v} ${id}`);
  }
  assert.equal(spor(MAI, "garzi-monitorizare-sanatate"), undefined);
});

test("condițiile de muncă din august: minim și maxim (art. 7 alin. (1))", () => {
  const m = {
    "periculoase-nivel-1-sanatate": [40, 55],
    "periculoase-nivel-2-sanatate": [30, 50],
    "periculoase-nivel-3-sanatate": [15, 30],
    "neonatologie-laborator-sanatate": [10, 20],
    "conditii-grele-sanatate": [5, 10],
    "izolare-sanatate": [5, 15],
  };
  for (const [id, [min, max]] of Object.entries(m)) {
    assert.equal(spor(AUGUST, id).valoare, min, id);
    assert.equal(spor(AUGUST, id).maxim, max, id);
  }
  assert.deepEqual(spor(AUGUST, "radiatii").optiuni.map((o) => o.valoare), [5, 10, 15, 20]);
  assert.deepEqual(spor(MAI, "radiatii").optiuni.map((o) => o.valoare), [2.5, 5, 7.5, 10]);
});

test("ATI apare la un singur nivel în fiecare variantă", () => {
  const cuATI = (v) =>
    lista(v)
      .filter((s) => /^periculoase-nivel/.test(s.id) && /\bATI\b/.test(s.descriere.split("ATI și secțiile")[0]))
      .map((s) => s.id);
  assert.deepEqual(cuATI(MAI), ["periculoase-nivel-2-sanatate"]);
  assert.deepEqual(cuATI(AUGUST), ["periculoase-nivel-1-sanatate"]);
  assert.deepEqual(cuATI(IULIE), []);
});

test("sporurile pentru condiții nu se adună între ele (art. 7)", () => {
  const altele = sporuriIncompatibile(lista(AUGUST), "periculoase-nivel-1-sanatate");
  for (const id of ["periculoase-nivel-2-sanatate", "periculoase-nivel-3-sanatate", "neonatologie-laborator-sanatate", "conditii-grele-sanatate", "radiatii"]) {
    assert.ok(altele.includes(id), id);
  }
  // În mai, radiațiile (lit. e) nu erau în lista celor care se exclud (lit. a-d).
  assert.ok(!sporuriIncompatibile(lista(MAI), "periculoase-nivel-1-sanatate").includes("radiatii"));
});

test("direcțiile de sănătate publică: ce nu se dă, pe variante (art. 7 alin. (6))", () => {
  const exclus = (v) => lista(v).filter((s) => s.exclusDsp).map((s) => s.id).sort();
  assert.deepEqual(exclus(MAI), ["conditii-grele-sanatate"]);
  assert.deepEqual(exclus(AUGUST), ["neonatologie-laborator-sanatate", "radiatii"]);
});

test("iulie: ce nu am putut verifica e marcat nesigur", () => {
  for (const id of ["periculoase-nivel-1-sanatate", "periculoase-nivel-2-sanatate", "neonatologie-laborator-sanatate", "tesa-leprozerii-sanatate", "radiatii"]) {
    assert.ok(spor(IULIE, id).nesigur, id);
  }
  assert.equal(spor(AUGUST, "periculoase-nivel-1-sanatate").nesigur, undefined);
});

test("celelalte anexe rămân la fel în toate variantele", () => {
  for (const a of ["I", "III", "IV", "V", "VI", "VII", "VIII", "IX"]) {
    const baza = sporuriPentruAnexa(a);
    for (const v of [IULIE, AUGUST]) assert.deepEqual(sporuriPentruAnexa(a, sporuriPeVarianta(SPORURI_STANDARD, v)), baza);
  }
});

test("exemplu de mână, august: bază 6.000 lei, 160 de ore, 40 de ore noaptea", () => {
  // tarif orar 6.000 / 160 = 37,5; 40 × 37,5 × 25% = 375 lei
  const r = calcBrut({
    salariuBaza: 6000,
    valoareReferinta: 4000,
    oreNormaLunara: 160,
    sporuri: [{ spor: spor(AUGUST, "noapte"), activ: true, ore: 40 }],
  });
  assert.equal(r.salariuBrut, 6375);
  // ture 15% din 6.000 = 900; weekend 16 ore × 37,5 × 40% = 240
  const t = calcBrut({
    salariuBaza: 6000,
    valoareReferinta: 4000,
    oreNormaLunara: 160,
    sporuri: [
      { spor: spor(AUGUST, "tura-sanatate"), activ: true },
      { spor: spor(AUGUST, "weekend-sanatate"), activ: true, ore: 16 },
    ],
  });
  assert.equal(t.salariuBrut, 7140);
});

test("textele sporurilor nu au emoji", () => {
  for (const v of [MAI, IULIE, AUGUST]) {
    for (const s of sporuriPeVarianta(SPORURI_STANDARD, v)) {
      assert.doesNotMatch(`${s.nume} ${s.descriere ?? ""} ${s.nesigur ?? ""}`, /\p{Extended_Pictographic}/u, s.id);
    }
  }
});

test("sporurile cu baza de calcul sau articolul neclar au nota „nesigur”", () => {
  // docs/verificare-calcule-2026-09-24.md: GREȘIT (nereparat) și NEVERIFICABIL
  const neclare = [
    "membru-csm-ales", "membru-csm-drept", "prima-ora-zbor", "prima-parasutare", "prima-rapel-elicopter",
    "prima-salt-elicopter-apa", "prima-scufundare", "prima-salt-recuperare-scafandri", "compensatie-civil-aparare",
    "retentie-pensie-militara", "indemnizatie-studiu-aparare", "indemnizatie-comanda-aparare", "indemnizatie-curs-aparare",
  ];
  for (const id of neclare) assert.ok(SPORURI_STANDARD.find((s) => s.id === id)?.nesigur, id);
});
