/**
 * Ghid: salariul învățătorului în proiectul legii salarizării (Anexa I). „Învățător” e denumirea de pe rândul cu studii de
 * nivel liceal (M); cu studii superioare de scurtă durată rândul se numește „institutor”, iar cu studii superioare de lungă
 * durată „profesor”. Ghidul le compară pe cele trei, pe grad didactic și vechime în învățământ; rândurile se potrivesc între
 * variante pe codul funcției, iar salariul de bază și netul se calculează cu funcțiile calculatorului (lib/tax.ts).
 */
import { VARIANTE, VARIANTA_IMPLICITA, getVarianta, type Varianta } from "../variants";
import { getFunctii, type CoefEntry } from "../variants-data";
import { aplicaGradatie, calcBrut, GRADATII, SAL_MIN_BRUT } from "../tax";
import { SITE_URL } from "../seo";
import type { Ghid } from "./tip";

const lei = (n: number) => n.toLocaleString("ro-RO");
const coef = (n: number) => n.toLocaleString("ro-RO", { maximumFractionDigits: 6 });

type Treapta = "debutant" | "definitiv" | "II" | "I";
const NUME: Record<Treapta, string> = { debutant: "debutant", definitiv: "definitiv", II: "gradul didactic II", I: "gradul didactic I" };
const vechimeText = (x: string) => x.replace(/(\d+)-(\d+)/, "$1–$2");

function treapta(e: CoefEntry): Treapta | null {
  if (/debutant/i.test(e.functie)) return "debutant";
  const m = e.functie.match(/grad didactic (definitiv|II|I)\b/i);
  return m ? (m[1]!.toLowerCase() === "definitiv" ? "definitiv" : (m[1]!.toUpperCase() as Treapta)) : null;
}

type Nivel = "liceal" | "scurta" | "lunga";
/** cele trei rânduri ale învățământului primar, după studii: învățător (M), institutor (SSD), profesor (S) */
function nivel(e: CoefEntry): Nivel | null {
  if (e.anexa !== "I" || e.coeficient <= 0 || !e.cod || /fără pregătire/i.test(e.functie)) return null;
  if (e.studii === "M" && /^Înv[ăa][țţ]ător; educatoare/i.test(e.functie)) return "liceal";
  if (e.studii === "SSD" && /^Institutor;/i.test(e.functie)) return "scurta";
  if (e.studii === "S" && /^Profesor; educator-puericultor/i.test(e.functie)) return "lunga";
  return null;
}

const baza = (e: CoefEntry, v: Varianta, g = 0) => aplicaGradatie(e.coeficient * v.valoareReferinta, g);
const net = (brut: number, v: Varianta) => calcBrut({ salariuBaza: brut, sporuri: [], valoareReferinta: v.valoareReferinta }).salariuNet;

export function ghid(): Ghid {
  const v = getVarianta(VARIANTA_IMPLICITA);
  const toate = getFunctii(v.id).filter((e) => nivel(e) !== null && treapta(e) !== null);
  const pe = (n: Nivel, t: Treapta, vech: string, id: Varianta["id"] = v.id) =>
    (id === v.id ? toate : getFunctii(id).filter((e) => nivel(e) !== null && treapta(e) !== null)).find(
      (e) => nivel(e) === n && treapta(e) === t && e.vechime === vech,
    );
  const DEB = "până la 1 an";
  const NIVELE: readonly Nivel[] = ["liceal", "scurta", "lunga"];
  const ETICHETA: Record<Nivel, string> = { liceal: "învățător (studii liceale)", scurta: "institutor (studii superioare scurte)", lunga: "profesor (studii superioare lungi)" };

  // punctele de comparație; fiecare trebuie să existe pe toate cele trei rânduri
  const PUNCTE: { t: Treapta; vech: string }[] = [
    { t: "debutant", vech: DEB },
    { t: "definitiv", vech: "1-5 ani" },
    { t: "II", vech: "10-15 ani" },
    { t: "I", vech: "peste 25 de ani" },
  ];
  for (const p of PUNCTE) for (const n of NIVELE) if (!pe(n, p.t, p.vech)) throw new Error(`ghid învățător: lipsește ${n} ${p.t} ${p.vech} în ${v.id}`);

  const val = (n: Nivel, p: { t: Treapta; vech: string }) => pe(n, p.t, p.vech)!;
  const bLicDeb = baza(val("liceal", PUNCTE[0]!), v);
  const nLicDeb = net(bLicDeb, v);
  const bLicI = baza(val("liceal", PUNCTE[3]!), v);
  const bScDeb = baza(val("scurta", PUNCTE[0]!), v);
  const bLuDeb = baza(val("lunga", PUNCTE[0]!), v);
  const bLuI = baza(val("lunga", PUNCTE[3]!), v);
  const nLuDeb = net(bLuDeb, v);

  const randuriLic = toate.filter((e) => nivel(e) === "liceal");
  const minLic = Math.min(...randuriLic.map((e) => baza(e, v)));
  const maxLic = Math.max(...randuriLic.map((e) => baza(e, v)));
  const subMinim = toate.filter((e) => baza(e, v) < SAL_MIN_BRUT).length;

  const comparatie = PUNCTE.map(
    (p) => `| ${NUME[p.t]}, ${p.t === "debutant" ? "sub 1 an" : vechimeText(p.vech)} | ${NIVELE.map((n) => lei(baza(val(n, p), v))).join(" | ")} |`,
  ).join("\n");
  const coeficienti = PUNCTE.map(
    (p) => `| ${NUME[p.t]}, ${p.t === "debutant" ? "sub 1 an" : vechimeText(p.vech)} | ${NIVELE.map((n) => coef(val(n, p).coeficient)).join(" | ")} |`,
  ).join("\n");

  // matricea învățătorului (studii liceale): vechime × grad didactic
  const VECH = ["1-5 ani", "5-10 ani", "10-15 ani", "15-20 ani", "20-25 ani", "peste 25 de ani"];
  const matrice = [
    `| ${vechimeText(DEB)} | ${lei(baza(val("liceal", PUNCTE[0]!), v))} | — | — | — |`,
    ...VECH.map(
      (x) =>
        `| ${vechimeText(x)} | — | ${(["definitiv", "II", "I"] as const)
          .map((t) => { const e = pe("liceal", t, x); return e ? lei(baza(e, v)) : "—"; })
          .join(" | ")} |`,
    ),
  ].join("\n");

  const defRef = val("liceal", PUNCTE[1]!);
  const grad = GRADATII.map((g) => `| ${g.nivel} | ${g.numeRange} | ${g.cota ? `+${g.cota.toLocaleString("ro-RO")}%` : "—"} | ${lei(baza(defRef, v, g.nivel))} | ${lei(net(baza(defRef, v, g.nivel), v))} |`).join("\n");
  const gMax = GRADATII.length - 1;

  // comparația între variante, pe cod, pentru învățătorul debutant și cel cu gradul I
  const refVar = [val("liceal", PUNCTE[0]!), val("liceal", PUNCTE[3]!)];
  const variante = refVar
    .map((e) => {
      const cel = VARIANTE.map((x) => {
        const r = getFunctii(x.id).find((y) => y.anexa === "I" && y.cod === e.cod && y.coeficient > 0);
        return r ? `${lei(baza(r, x))} (${coef(r.coeficient)})` : "—";
      });
      return `| ${NUME[treapta(e)!]}, ${e.vechime === DEB ? "sub 1 an" : vechimeText(e.vechime)} | ${cel.join(" | ")} |`;
    })
    .join("\n");

  const raspuns = `În proiectul legii salarizării din ${v.eticheta}, un învățător debutant cu studii liceale ar avea salariul de bază de ${lei(bLicDeb)} lei brut și ${lei(nLicDeb)} lei net, fără sporuri. Un institutor debutant ar avea ${lei(bScDeb)} lei brut, iar un profesor pentru învățământul primar, cu studii superioare lungi, ${lei(bLuDeb)} lei brut. Proiectul nu a fost adoptat.`;

  const corp = `## Cât ar fi salariul unui învățător pe noua lege?
În varianta din ${v.eticheta} a proiectului, salariul de bază depinde de studiile cu care e încadrat învățătorul, nu doar de titlu. Cu studii de nivel liceal (rândul „învățător”), un debutant ar avea **${lei(bLicDeb)} lei brut pe lună**, adică ${lei(nLicDeb)} lei net fără sporuri și fără persoane în întreținere. Suma vine din coeficientul ${coef(val("liceal", PUNCTE[0]!).coeficient)} înmulțit cu valoarea de referință de ${lei(v.valoareReferinta)} lei (${v.articolValoareReferinta}), cu rotunjire în sus la leu (art. 10 alin. (4) din proiect).

Cu gradul didactic I și peste 25 de ani în învățământ, același rând ajunge la ${lei(bLicI)} lei brut, la gradația 0. Cifrele nu includ sporuri și gradații din vechimea în muncă.

## Învățător, institutor sau profesor: ce rând din grilă te privește?
Grila (Anexa I) nu are un rând „învățător” pentru toți. Rândurile pentru învățământul primar se împart după studii:

- **învățător**, studii de nivel liceal: rândul „învățător; educatoare; educator-puericultor; maistru-instructor”;
- **institutor**, studii superioare de scurtă durată: rândul „institutor; educator-puericultor; maistru instructor”;
- **profesor**, studii superioare de lungă durată: rândul „profesor; educator-puericultor; profesor-antrenor”.

Cine a absolvit o facultate și predă la clasele primare se încadrează, după studii, pe rândul de profesor sau de institutor, nu pe cel de învățător. Funcția și studiile din statul tău de funcții decid rândul; ghidul reproduce doar grila.

## Cât diferă salariile celor trei rânduri?
Salariul de bază, la gradația 0, în varianta din ${v.eticheta} (lei brut):

| Gradul didactic, vechimea în învățământ | ${NIVELE.map((n) => ETICHETA[n]).join(" | ")} |
|---|---|---|---|
${comparatie}

Coeficienții din spatele sumelor:

| Gradul didactic, vechimea în învățământ | ${NIVELE.map((n) => ETICHETA[n]).join(" | ")} |
|---|---|---|---|
${coeficienti}

${subMinim === 0 ? `Toate rândurile din tabel sunt peste salariul minim brut de ${lei(SAL_MIN_BRUT)} lei, așa că regula din art. 10 alin. (8) (se plătește cel puțin salariul minim) nu intervine.` : `${subMinim} dintre rânduri sunt sub salariul minim brut de ${lei(SAL_MIN_BRUT)} lei; acolo se plătește salariul minim (art. 10 alin. (8)).`} Pentru profesor, debutantul are ${lei(nLuDeb)} lei net, iar cu gradul didactic I și peste 25 de ani în învățământ salariul de bază ajunge la ${lei(bLuI)} lei brut.

## Cât ia un învățător cu studii liceale, pe grad didactic și vechime?
Rândul „învățător” are ${randuriLic.length}${randuriLic.length === 1 ? " rând" : randuriLic.length % 100 >= 2 && randuriLic.length % 100 <= 19 ? " de rânduri" : " rânduri"} în grilă, iar salariul de bază merge de la ${lei(minLic)} la ${lei(maxLic)} lei brut, la gradația 0 (lei, varianta din ${v.eticheta}). O liniuță înseamnă că grila nu are rândul respectiv:

| Vechime în învățământ | debutant | definitiv | gradul didactic II | gradul didactic I |
|---|---|---|---|---|
${matrice}

Debutantul are un singur rând, cu vechime sub 1 an; de la definitivat în sus contează gradul didactic și vechimea în învățământ.

## Cât adaugă gradațiile?
Gradația vine din vechimea în muncă, nu din vechimea în învățământ (art. 13 din proiect): salariul din grilă crește succesiv cu +7,5% după 3 ani de muncă, apoi cu câte +5%, +5%, +2,5% și +2,5%. Pentru învățătorul definitiv cu liceul, cu 1–5 ani în învățământ:

| Gradația | Vechime în muncă | Creștere | Salariu de bază (lei) | Net (lei) |
|---|---|---|---|---|
${grad}

Cu gradul didactic I, peste 25 de ani în învățământ și gradația maximă, salariul de bază al învățătorului cu studii liceale ar fi ${lei(baza(val("liceal", PUNCTE[3]!), v, gMax))} lei brut.

## Ce s-a schimbat între cele trei variante ale proiectului?
Ministerul Muncii a publicat trei variante: ${VARIANTE.map((x) => `${x.eticheta} (valoarea de referință ${lei(x.valoareReferinta)} lei)`).join(", ")}. Salariul de bază al învățătorului cu studii liceale, la gradația 0, cu coeficientul în paranteză:

| Gradul didactic, vechimea | ${VARIANTE.map((x) => x.eticheta).join(" | ")} |
|---|${VARIANTE.map(() => "---|").join("")}
${variante}

Rândurile sunt potrivite între variante după codul funcției din grilă.

## Unde găsesc și celelalte funcții din învățământul preuniversitar?
Educatoarea stă pe același rând ca învățătorul cu studii liceale; vezi [salariul educatoarei pe noua lege](/ghiduri/salariu-educatoare-noua-lege). Pentru profesorul cu studii superioare, cu tabel pe grade didactice, vezi [salariul profesorului](/ghiduri/salariu-profesor-noua-lege) și [salariul profesorului debutant](/ghiduri/salariu-profesor-debutant). Pentru salariul tău, cu gradație, sporuri și net, folosește [calculatorul](/).

> Atenție: legea nu a fost adoptată. Pe 26 august 2026 partidele au anunțat că nu au ajuns la consens și s-au angajat să adopte legea până la sfârșitul anului. Cifrele de mai sus arată ce prevede proiectul, nu salariile în vigoare.`;

  return {
    slug: "salariu-invatator",
    categorie: "Ghid",
    titlu: "Salariu învățător pe noua lege: cât ar câștiga, după studii",
    titluMeta: "Salariu învățător 2026 pe noua lege, după studii și grad",
    descriere: `Învățătorul în proiectul din ${v.eticheta}: de la ${lei(bLicDeb)} lei brut (liceu, debutant) la ${lei(bLicI)} lei (gradul I), plus institutor și profesor.`,
    cuvantCheie: "salariu invatator",
    raspuns,
    peScurt: [
      `Învățător debutant, studii liceale: ${lei(bLicDeb)} lei brut, ${lei(nLicDeb)} lei net fără sporuri.`,
      `Cu gradul didactic I și peste 25 de ani în învățământ: ${lei(bLicI)} lei brut (rândul „învățător”).`,
      `Institutor debutant: ${lei(bScDeb)} lei brut; profesor debutant pentru învățământul primar: ${lei(bLuDeb)} lei brut.`,
      `Rândul din grilă depinde de studii: învățător (liceu), institutor (superioare scurte), profesor (superioare lungi).`,
      `Valoarea de referință din ${v.eticheta}: ${lei(v.valoareReferinta)} lei (${v.articolValoareReferinta}).`,
    ],
    publicat: "2026-12-18",
    actualizat: "2026-12-18",
    corp,
    faq: [
      {
        q: "Cât ar câștiga net un învățător debutant pe noua lege?",
        a: `În varianta din ${v.eticheta}, cu studii liceale: ${lei(nLicDeb)} lei net, din ${lei(bLicDeb)} lei brut, fără sporuri și fără persoane în întreținere.`,
      },
      {
        q: "Care e diferența dintre învățător, institutor și profesor în grilă?",
        a: `Studiile. Învățătorul are rândul cu studii de nivel liceal, institutorul pe cel cu studii superioare de scurtă durată, profesorul pe cel cu studii superioare de lungă durată. Coeficienții diferă, deci și salariul de bază.`,
      },
      {
        q: "Contează vechimea în învățământ sau vechimea în muncă?",
        a: `Amândouă, în feluri diferite. Vechimea în învățământ și gradul didactic aleg rândul din grilă; vechimea în muncă dă gradațiile (art. 13 din proiect), care cresc salariul din rândul ales.`,
      },
      {
        q: "De când s-ar aplica noile salarii pentru învățători?",
        a: `Nu încă. Proiectul nu a fost adoptat. Varianta din ${v.eticheta} prevede intrarea în vigoare pe ${v.intrareInVigoareText} (${v.articolIntrareInVigoare}), dar doar dacă legea e votată și promulgată.`,
      },
      {
        q: "Ce se întâmplă dacă noul salariu e mai mic decât cel de acum?",
        a: `Proiectul prevede o diferență salarială tranzitorie (${v.articolDiferentaTranzitorie} în varianta din ${v.eticheta}), raportată la salariul din ${v.referintaDiferentaTranzitorie}. Salariile de acum, pe Legea 153/2017, nu sunt calculate aici.`,
      },
    ],
    surse: [
      ...v.surse.map((s) => ({ titlu: s.titlu, url: s.url.startsWith("/") ? `${SITE_URL}${s.url}` : s.url })),
      { titlu: "Codul fiscal, Legea 227/2015 (Portal legislativ)", url: "https://legislatie.just.ro/Public/DetaliiDocument/171282", nota: "art. 77 (deducerea personală), art. 78 (impozitul), art. 138 (CAS), art. 156 (CASS)" },
    ],
    legaturi: [
      ["/grila/invatamant-cercetare", "Grila completă a învățământului (Anexa I)"],
      ["/", "Calculatorul: salariul tău, cu gradație, sporuri și net"],
      ["/ghiduri/salariu-educatoare-noua-lege", "Salariul educatoarei pe noua lege"],
      ["/ghiduri/salariu-profesor-noua-lege", "Salariul profesorului pe noua lege"],
    ],
  };
}
