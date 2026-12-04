/**
 * Ghid: „sporul de vechime” al bugetarilor în proiectul legii salarizării = gradațiile din vechimea în
 * muncă (art. 13; la Anexa VI, art. 4 din reglementările speciale). Procentele vin din lib/tax.ts, rândurile
 * de exemplu din seturile variantelor (potrivite pe codul funcției), iar sumele se calculează ca în calculator.
 */
import { VARIANTE, VARIANTA_IMPLICITA, getVarianta, type Varianta } from "../variants";
import { getFunctii, type CoefEntry } from "../variants-data";
import { aplicaGradatie, calcBrut, GRADATII, GRADATII_APARARE, SAL_MIN_BRUT, type GradatieInfo } from "../tax";
import { SITE_URL } from "../seo";
import type { Ghid } from "./tip";

const lei = (n: number) => n.toLocaleString("ro-RO");
const zec = (n: number, z = 2) => n.toLocaleString("ro-RO", { maximumFractionDigits: z });

const EXEMPLE = [
  { nume: "Profesor, studii superioare de lungă durată, definitiv, 1–5 ani în învățământ", scurt: "Profesor definitiv", anexa: "I", cod: "11.00501003.01.6" },
  { nume: "Asistent medical cu studii superioare (unitate de categoria a II-a)", scurt: "Asistent medical (S)", anexa: "II", cod: "21.00201027.11.1" },
  { nume: "Bibliotecar cu studii superioare, gradul I", scurt: "Bibliotecar gradul I (S)", anexa: "III", cod: "32.00201001.10.2" },
  { nume: "Infirmieră în unitate sanitară (categoria a II-a)", scurt: "Infirmieră", anexa: "II", cod: "21.00209001.02.1" },
] as const;

function rand(v: Varianta, anexa: string, cod: string): CoefEntry | undefined {
  return getFunctii(v.id).find((e) => e.anexa === anexa && e.cod === cod && e.coeficient > 0);
}

/** salariul de bază la gradația g, cu salariul minim garantat (art. 10 alin. (8)) */
const baza = (coeficient: number, v: Varianta, g = 0) => Math.max(aplicaGradatie(coeficient * v.valoareReferinta, g), SAL_MIN_BRUT);
const net = (brut: number, v: Varianta) => calcBrut({ salariuBaza: brut, sporuri: [], valoareReferinta: v.valoareReferinta }).salariuNet;
/** creșterea totală, în procente, după aplicarea succesivă a tuturor cotelor */
const cumulat = (t: GradatieInfo[], pana: number) => (t.slice(1, pana + 1).reduce((f, g) => f * (1 + g.cota / 100), 1) - 1) * 100;

export function ghid(): Ghid {
  const v = getVarianta(VARIANTA_IMPLICITA);
  const VR = v.valoareReferinta;
  const g5 = GRADATII.length - 1;
  const gAp = GRADATII_APARARE.length - 1;
  const total = cumulat(GRADATII, g5);
  const totalAp = cumulat(GRADATII_APARARE, gAp);
  const adunat = GRADATII.reduce((s, g) => s + g.cota, 0);

  const exemple = EXEMPLE.map((x) => {
    const r = rand(v, x.anexa, x.cod);
    if (!r) throw new Error(`ghid spor de vechime: lipsește ${x.cod} în ${v.id}`);
    return { ...x, r };
  });
  const prof = exemple[0]!;

  const exCoef = 2;
  const ex = (g: number) => aplicaGradatie(exCoef * VR, g);
  const tabelGradatii = GRADATII.map(
    (g) => `| ${g.nivel} | ${g.numeRange} | ${g.cota ? `+${zec(g.cota)}%` : "—"} | ${g.nivel ? `+${zec(cumulat(GRADATII, g.nivel))}%` : "—"} | ${lei(ex(g.nivel))} |`,
  ).join("\n");

  const pasi = GRADATII.slice(1)
    .map((g) => `${g.nivel}. Gradația ${g.nivel} (${g.numeRange}): ${lei(ex(g.nivel - 1))} lei + ${zec(g.cota)}% = **${lei(ex(g.nivel))} lei**.`)
    .join("\n");

  const tabelFunctii = exemple
    .map((x) => {
      const a = baza(x.r.coeficient, v, 0);
      const b = baza(x.r.coeficient, v, g5);
      return `| ${x.scurt} | ${lei(a)} | ${lei(baza(x.r.coeficient, v, 1))} | ${lei(baza(x.r.coeficient, v, 3))} | ${lei(b)} | +${lei(b - a)} |`;
    })
    .join("\n");

  const tabelNet = exemple
    .map((x) => {
      const a = net(baza(x.r.coeficient, v, 0), v);
      const b = net(baza(x.r.coeficient, v, g5), v);
      return `| ${x.scurt} | ${lei(a)} | ${lei(b)} | +${lei(b - a)} |`;
    })
    .join("\n");

  // coeficientul minim al grilei (art. 10 alin. (3)): de la ce gradație trece peste salariul minim
  const cMin = 1;
  const primaPeste = GRADATII.find((g) => aplicaGradatie(cMin * VR, g.nivel) > SAL_MIN_BRUT);
  const frazaMinim =
    aplicaGradatie(cMin * VR, 0) >= SAL_MIN_BRUT || !primaPeste
      ? `La coeficientul ${zec(cMin)}, cel mai mic din grilă, salariul de bază este ${lei(aplicaGradatie(cMin * VR, 0))} lei la gradația 0, iar salariul minim brut de azi este ${lei(SAL_MIN_BRUT)} lei.`
      : `La coeficientul ${zec(cMin)}, cel mai mic permis în grilă (art. 10 alin. (3)), calculul dă ${lei(aplicaGradatie(cMin * VR, 0))} lei la gradația 0, sub salariul minim brut de azi, de ${lei(SAL_MIN_BRUT)} lei. Se plătește salariul minim (art. 10 alin. (8)), iar vechimea începe să se vadă în bani abia de la gradația ${primaPeste.nivel} (${primaPeste.numeRange}): ${lei(aplicaGradatie(cMin * VR, primaPeste.nivel))} lei.`;

  const g5Ap = GRADATII_APARARE[gAp]!;
  const tabelAp = GRADATII_APARARE.map((g) => `| ${g.nivel} | ${g.numeRange} | ${g.cota ? `+${zec(g.cota)}%` : "—"} | ${lei(aplicaGradatie(exCoef * VR, g.nivel, GRADATII_APARARE))} |`).join("\n");

  const variante = VARIANTE.map((x) => {
    const r = rand(x, prof.anexa, prof.cod);
    if (!r) return `| ${x.eticheta} | ${lei(x.valoareReferinta)} | — | — | — |`;
    return `| ${x.eticheta} | ${lei(x.valoareReferinta)} | ${zec(r.coeficient, 6)} | ${lei(baza(r.coeficient, x, 0))} | ${lei(baza(r.coeficient, x, g5))} |`;
  }).join("\n");

  const lista = GRADATII.slice(1).map((g) => `${zec(g.cota)}%`);
  const cote = `${lista.slice(0, -1).join(", ")} și ${lista.at(-1)}`;

  const raspuns = `În proiectul legii salarizării, sporul de vechime al bugetarilor înseamnă gradații: cinci majorări succesive de ${cote}, după 3, 5, 10, 15 și 20 de ani de muncă, în total +${zec(total)}%. Militarii și polițiștii au reguli separate. Proiectul nu a fost adoptat.`;

  const corp = `## Cât este sporul de vechime la bugetari pe noua lege?
Vechimea în muncă ar crește salariul de bază al unei funcții de execuție cu până la **+${zec(total)}% după 20 de ani**, în varianta din ${v.eticheta} a proiectului. În articolele legii, creșterea nu apare ca un spor trecut separat, ci ca **gradație**: o majorare care intră în salariul de bază (art. 13 alin. (3) din proiect). Coeficienții din grilă sunt la gradația 0, adică pentru o vechime de până la 3 ani (art. 13 alin. (2)).

Tabelul folosește ca exemplu o funcție cu coeficientul ${zec(exCoef)}, deci ${zec(exCoef)} × ${lei(VR)} lei (valoarea de referință, ${v.articolValoareReferinta}):

| Gradația | Vechime în muncă | Cota gradației | Creștere totală față de gradația 0 | Salariu de bază (lei) |
${tabelGradatii}

## Cum se calculează sporul de vechime pas cu pas?
Fiecare cotă se aplică **peste salariul rezultat din gradația dinainte**, nu peste salariul de la început (art. 13 alin. (3)). Pentru exemplul de mai sus, pornind de la ${lei(ex(0))} lei:

${pasi}

De aceea totalul este +${zec(total)}%, nu ${zec(adunat)}%, cât ar ieși dacă ai aduna cotele. Salariul de bază se rotunjește din leu în leu în favoarea salariatului (art. 10 alin. (4)). Pentru cine se angajează deja cu vechime, salariul se stabilește aplicând succesiv toate cotele până la gradația deținută (art. 13 alin. (5)).

## Câți lei aduce vechimea pe funcții concrete?
Aceeași cotă dă sume diferite, pentru că pornește de la coeficienți diferiți. Salariul de bază brut, în lei pe lună, fără sporuri, în varianta din ${v.eticheta}:

| Funcția | Sub 3 ani | 3–5 ani | 10–15 ani | Peste 20 de ani | Diferența totală |
${tabelFunctii}

Rândurile din grilă folosite: ${exemple.map((x) => `${x.nume} (coeficient ${zec(x.r.coeficient, 6)})`).join("; ")}. La sănătate, coeficienții publicați sunt pentru unitățile de categoria a II-a; cele 6 categorii și factorii pe grupe se stabilesc prin hotărâre a Guvernului și nu pot fi calculate acum. La profesori, rândul ales depinde și de vechimea în învățământ; tabelul ține rândul fix și schimbă numai gradația.

## Cât înseamnă vechimea în bani net?
Pentru aceleași rânduri, netul calculat cu regulile fiscale de azi (25% CAS, 10% CASS, 10% impozit, fără persoane în întreținere și fără deducerea pentru tineri):

| Funcția | Net sub 3 ani (lei) | Net peste 20 de ani (lei) | Diferența netă |
${tabelNet}

Diferența netă nu urmează exact procentul din brut acolo unde la salarii mai mici se aplică deducerea personală (art. 77 din Codul fiscal). Pentru situația ta, cu persoane în întreținere sau sporuri, folosește [calculatorul](/).

## De când primești gradația și contează vechimea din privat?
Gradația se acordă **de la data de întâi a lunii următoare** celei în care ai împlinit condițiile (art. 13 alin. (4)). Dacă împlinești 5 ani de muncă într-o lună, noul salariu de bază curge din luna următoare.

Vechimea din privat contează: angajatorul ia în considerare integral și perioadele lucrate anterior în alte domenii de activitate decât cele bugetare (art. 13 alin. (6)). La reluarea activității după concediul pentru creșterea copilului sau după altă suspendare, gradația se stabilește ținând cont și de perioadele care, potrivit legilor speciale, constituie vechime în muncă (art. 24 alin. (2)). Ce perioade anume intră în cazul tău rezultă din acele legi, nu din grilă.

## Cine nu primește gradații separat?
Mai multe categorii nu primesc gradațiile din art. 13 peste coeficientul din anexă:

- **Funcțiile de conducere:** gradația de la nivelul maxim este deja inclusă în salariul de bază (art. 10 alin. (6)).
- **Demnitarii (Anexa IX) și înalții funcționari publici:** gradația este inclusă în indemnizația sau salariul prevăzut în anexă (art. 13 alin. (1)).
- **Judecătorii, procurorii și celălalt personal plătit cu indemnizație de încadrare (Anexa V):** indemnizația se stabilește în raport cu funcția, gradul, gradația și vechimea în funcție (art. 7 lit. p)), așa că nu se mai adaugă gradații peste coeficient.
- **Militarii, polițiștii și polițiștii de penitenciare:** sunt exceptați de la art. 13 și au gradațiile lor.

## Ce spor de vechime au militarii și polițiștii?
Au **${gAp} gradații de câte +${zec(g5Ap.cota)}%**, la 3, 6, 9, 12, 15, 18 și 21 de ani de serviciu în calitate de militar sau polițist, aplicate succesiv: în total +${zec(totalAp)}% pe solda de funcție sau salariul de funcție (art. 4 alin. (1)–(3) din reglementările speciale ale Anexei VI). Solda de grad, a doua componentă a soldei lunare, nu primește gradații. Exemplu pe o soldă de funcție cu coeficientul ${zec(exCoef)}:

| Gradația | Timp servit | Cota | Soldă de funcție (lei) |
${tabelAp}

Persoanele chemate sau rechemate în activitate, rezerviștii și unele situații legate de școlile militare au reguli proprii (art. 4 alin. (4)–(7)), pe care calculatorul nu le modelează. Detalii pe grade: [salariul militarului pe noua lege](/ghiduri/salariu-militar).

## S-au schimbat gradațiile între cele trei variante ale proiectului?
Cotele din art. 13 sunt aceleași în variantele din ${VARIANTE.map((x) => x.eticheta).join(", ")}. S-au schimbat însă valoarea de referință și coeficienții, deci și suma în lei. Pentru profesorul definitiv din tabel:

| Varianta | Valoarea de referință (lei) | Coeficient | Sub 3 ani (lei) | Peste 20 de ani (lei) |
${variante}

## Ce se întâmplă când salariul din grilă e sub salariul minim?
${frazaMinim} Salariul minim din 2027 nu este tratat aici.

## Ce greșeli apar cel mai des la calculul vechimii?
Cinci confuzii de evitat:

- **Adunarea procentelor:** cotele se aplică una peste alta, nu se însumează.
- **Confuzia cu vechimea în învățământ, în funcție sau în specialitate:** acestea aleg rândul din grilă, iar vechimea în muncă dă gradația. Formula completă este explicată în [cum se calculează salariul de bază](/ghiduri/cum-se-calculeaza-salariul-de-baza).
- **Adăugarea gradației peste o funcție de conducere:** acolo este deja inclusă.
- **Aplicarea gradației pe solda de grad:** la militari și polițiști se majorează numai solda de funcție sau salariul de funcție.
- **Tratarea cifrelor ca salarii în plată:** sunt calcule pe un proiect, nu pe legea în vigoare.

## Unde calculezi vechimea pentru funcția ta?
În [calculatorul de salarii bugetari](/) alegi funcția din grilă și vechimea în muncă, iar gradația se aplică automat, cu brut, net și sporuri. Toți coeficienții de pornire sunt în [grilele de salarizare pe domenii](/grila).

> Atenție: legea nu a fost adoptată. Pe 26 august 2026 partidele au anunțat că nu au ajuns la consens și s-au angajat să adopte legea până la sfârșitul anului. Gradațiile și sumele de mai sus arată ce prevede proiectul, nu salariile în vigoare.`;

  return {
    slug: "spor-de-vechime-bugetari",
    categorie: "Ghid",
    titlu: "Spor de vechime la bugetari: cât adaugă gradațiile pe noua lege",
    titluMeta: "Spor de vechime bugetari: gradațiile pe noua lege (2026)",
    descriere: `Sporul de vechime la bugetari în proiectul din ${v.eticheta}: 5 gradații, +${zec(total)}% după 20 de ani. Calcul pas cu pas, în lei brut și net.`,
    cuvantCheie: "spor de vechime bugetari",
    raspuns,
    peScurt: [
      `5 gradații peste gradația 0: ${cote}, aplicate succesiv (art. 13 alin. (3)).`,
      `După 20 de ani de muncă: +${zec(total)}% la salariul de bază. La coeficientul ${zec(exCoef)}: de la ${lei(ex(0))} la ${lei(ex(g5))} lei brut.`,
      `Gradația se acordă de la 1 a lunii următoare, iar vechimea din privat se ia în calcul (art. 13 alin. (4) și (6)).`,
      `Militari și polițiști: ${gAp} gradații de ${zec(g5Ap.cota)}%, în total +${zec(totalAp)}%, doar pe solda de funcție.`,
      `La conducere, gradația maximă este deja inclusă în salariu (art. 10 alin. (6)).`,
    ],
    publicat: "2026-12-04",
    actualizat: "2026-12-04",
    corp,
    faq: [
      {
        q: "Există un calculator pentru sporul de vechime la bugetari?",
        a: "Da: în calculatorul de salarii bugetari de pe România Transparentă alegi funcția și vechimea în muncă, iar gradația se aplică automat peste salariul din grilă. Calculul este pe proiectul legii, care nu a fost adoptat.",
      },
      {
        q: "Cât este sporul de vechime după 10 ani de muncă?",
        a: `La 10 ani începe gradația 3: în total +${zec(cumulat(GRADATII, 3))}% față de gradația 0. La coeficientul ${zec(exCoef)} și valoarea de referință de ${lei(VR)} lei, salariul de bază ar fi ${lei(ex(3))} lei brut.`,
      },
      {
        q: "Se ia în calcul vechimea din mediul privat?",
        a: "Da. Art. 13 alin. (6) din proiect cere angajatorului să ia în considerare integral și perioadele lucrate anterior în alte domenii de activitate decât cele bugetare.",
      },
      {
        q: "Peste 25 de ani de muncă mai crește ceva?",
        a: `Nu prin gradații: ultima, gradația ${g5}, începe la peste 20 de ani. La unele funcții, de exemplu în învățământ, există însă rânduri separate după vechimea în învățământ, care schimbă coeficientul.`,
      },
      {
        q: "De când s-ar aplica aceste gradații?",
        a: `Varianta din ${v.eticheta} propunea intrarea în vigoare a legii pe ${v.intrareInVigoareText} (${v.articolIntrareInVigoare}), dar proiectul nu a fost adoptat, deci nu se aplică.`,
      },
    ],
    surse: [
      ...v.surse.map((s) => ({ titlu: s.titlu, url: s.url.startsWith("/") ? `${SITE_URL}${s.url}` : s.url })),
      { titlu: "Proiectul legii, 20 august 2026 (pdf, copie locală)", url: `${SITE_URL}/sources/Proiect-lege-20-august-2026.pdf`, nota: "art. 7, 10, 13 și 24" },
      { titlu: "Anexa VI, reglementări speciale (docx, copie locală)", url: `${SITE_URL}/sources/Anexa-VI-reglementari-speciale-20-mai-2026.docx`, nota: "art. 4: gradațiile militarilor și polițiștilor" },
      { titlu: "Codul fiscal, Legea 227/2015 (Portal legislativ)", url: "https://legislatie.just.ro/Public/DetaliiDocument/171282", nota: "art. 77 (deducerea personală), art. 78 (impozitul), art. 138 (CAS), art. 156 (CASS)" },
    ],
    legaturi: [
      ["/", "Calculatorul: salariul tău, cu vechime, sporuri și net"],
      ["/grila", "Grilele de salarizare pe domenii"],
      ["/ghiduri/cum-se-calculeaza-salariul-de-baza", "Cum se calculează salariul de bază pe noua lege"],
    ],
  };
}
