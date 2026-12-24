/**
 * Ghid: salariul infirmierei, al îngrijitoarei și al brancardierului în proiectul legii salarizării
 * (Anexa II, capitolul I: punctul 2 = unități sanitare, punctul 3 = asistență socială). Coeficienții vin din seturile
 * variantelor (lib/variants-data.ts), potriviți între variante pe codul funcției; salariul de bază și netul se
 * calculează cu aceleași funcții ca în calculator (lib/tax.ts).
 */
import { VARIANTE, VARIANTA_IMPLICITA, getVarianta, type Varianta } from "../variants";
import { getFunctii, type CoefEntry } from "../variants-data";
import { aplicaGradatie, calcBrut, GRADATII, SAL_MIN_BRUT } from "../tax";
import { SITE_URL } from "../seo";
import { STADIU_TEXT } from "../stadiu";
import type { Ghid } from "./tip";

const lei = (n: number) => n.toLocaleString("ro-RO");
const coef = (n: number) => n.toLocaleString("ro-RO", { maximumFractionDigits: 6 });

/** rândurile din grilă, după cod (același cod în toate variantele) */
const SANITARE = {
  infirmiera: "21.00209001.02.1",
  debutanta: "21.00209002.02.1",
  ingrijitoare: "21.00209003.05.1",
} as const;
const SOCIALE = {
  infirmiera: "21.00304001.01.1",
  debutanta: "21.00304002.01.1",
  ingrijitoare: "21.00304005.02.1",
} as const;

function rand(id: Varianta["id"], capitol: "CI 2" | "CI 3", cod: string): CoefEntry | undefined {
  return getFunctii(id).find((e) => e.anexa === "II" && e.capitol === capitol && e.cod === cod && e.coeficient > 0);
}

const baza = (e: CoefEntry, v: Varianta, g = 0) => Math.max(aplicaGradatie(e.coeficient * v.valoareReferinta, g), SAL_MIN_BRUT);
const net = (brut: number, v: Varianta) => calcBrut({ salariuBaza: brut, sporuri: [], valoareReferinta: v.valoareReferinta }).salariuNet;

export function ghid(): Ghid {
  const v = getVarianta(VARIANTA_IMPLICITA);
  const cerut = (capitol: "CI 2" | "CI 3", cod: string): CoefEntry => {
    const r = rand(v.id, capitol, cod);
    if (!r) throw new Error(`ghid infirmieră: lipsește ${cod} (${capitol}) în ${v.id}`);
    return r;
  };
  const sInf = cerut("CI 2", SANITARE.infirmiera);
  const sDeb = cerut("CI 2", SANITARE.debutanta);
  const sIng = cerut("CI 2", SANITARE.ingrijitoare);
  const aInf = cerut("CI 3", SOCIALE.infirmiera);
  const aDeb = cerut("CI 3", SOCIALE.debutanta);
  const aIng = cerut("CI 3", SOCIALE.ingrijitoare);

  const g5 = GRADATII.length - 1;
  const toate = [sInf, sDeb, sIng, aInf, aDeb, aIng];
  const min = Math.min(...toate.map((e) => baza(e, v)));
  const max = Math.max(...toate.map((e) => baza(e, v)));
  const cuDeducere = toate.filter((e) => baza(e, v) <= SAL_MIN_BRUT + 2000).length;

  const linie = (nume: string, e: CoefEntry) =>
    `| ${nume} | ${coef(e.coeficient)} | ${lei(baza(e, v))} | ${lei(baza(e, v, g5))} | ${lei(net(baza(e, v), v))} |`;
  const tabelSanitar = [
    linie("Infirmieră", sInf),
    linie("Infirmieră debutantă", sDeb),
    linie("Brancardier, îngrijitoare, spălătoreasă", sIng),
  ].join("\n");
  const tabelSocial = [
    linie("Infirmieră", aInf),
    linie("Infirmieră debutantă", aDeb),
    linie("Îngrijitoare, spălătoreasă", aIng),
  ].join("\n");

  const grad = GRADATII.map(
    (g) => `| ${g.nivel} | ${g.numeRange} | ${g.cota ? `+${g.cota.toLocaleString("ro-RO")}%` : "—"} | ${lei(baza(sInf, v, g.nivel))} | ${lei(net(baza(sInf, v, g.nivel), v))} |`,
  ).join("\n");

  const celeTrei = (capitol: "CI 2" | "CI 3", cod: string, x: Varianta) => {
    const r = rand(x.id, capitol, cod);
    return r ? lei(baza(r, x)) : "—";
  };
  const comparatie = [
    ["Infirmieră, unități sanitare", "CI 2", SANITARE.infirmiera],
    ["Infirmieră debutantă, unități sanitare", "CI 2", SANITARE.debutanta],
    ["Brancardier, îngrijitoare, unități sanitare", "CI 2", SANITARE.ingrijitoare],
    ["Infirmieră, asistență socială", "CI 3", SOCIALE.infirmiera],
    ["Îngrijitoare, asistență socială", "CI 3", SOCIALE.ingrijitoare],
  ]
    .map(([nume, cap, cod]) => `| ${nume} | ${VARIANTE.map((x) => celeTrei(cap as "CI 2" | "CI 3", cod!, x)).join(" | ")} |`)
    .join("\n");

  const idx = VARIANTE.findIndex((x) => x.id === v.id);
  const ant = idx > 0 ? VARIANTE[idx - 1] : null;
  const antInf = ant ? rand(ant.id, "CI 2", SANITARE.infirmiera) : undefined;
  const frazaVariante =
    ant && antInf
      ? `Coeficientul infirmierei din unitățile sanitare ${antInf.coeficient === sInf.coeficient ? "a rămas la fel" : `a trecut de la ${coef(antInf.coeficient)} la ${coef(sInf.coeficient)}`} față de varianta din ${ant.eticheta}, iar valoarea de referință ${ant.valoareReferinta === v.valoareReferinta ? `a rămas ${lei(v.valoareReferinta)} lei` : `a trecut de la ${lei(ant.valoareReferinta)} la ${lei(v.valoareReferinta)} lei`}.`
      : "";

  const raspuns = `În proiectul legii salarizării din ${v.eticheta}, o infirmieră dintr-o unitate sanitară ar avea salariul de bază de ${lei(baza(sInf, v))} lei brut pe lună (coeficient ${coef(sInf.coeficient)} × ${lei(v.valoareReferinta)} lei), iar o infirmieră debutantă ${lei(baza(sDeb, v))} lei, fără sporuri. Proiectul nu a fost adoptat.`;

  const corp = `## Cât ar câștiga o infirmieră pe noua lege?
Salariul de bază al unei infirmiere dintr-o unitate sanitară ar fi de **${lei(baza(sInf, v))} lei brut pe lună** la gradația 0, în varianta din ${v.eticheta} a proiectului. Se obține înmulțind coeficientul din grilă, ${coef(sInf.coeficient)}, cu valoarea de referință de ${lei(v.valoareReferinta)} lei (${v.articolValoareReferinta}), cu rotunjire în sus la leu. Net, fără sporuri și fără persoane în întreținere, rămân ${lei(net(baza(sInf, v), v))} lei.

Grila are rânduri separate pentru personalul din unitățile sanitare (Anexa II, capitolul I, punctul 2) și pentru cel din unitățile de asistență socială (punctul 3). Aceeași funcție are alt coeficient în fiecare.

## Cât ia infirmiera, brancardierul și îngrijitoarea în unitățile sanitare?
Grila unităților sanitare are un rând pentru infirmieră, unul pentru infirmiera debutantă și unul comun pentru brancardier, îngrijitoare și spălătoreasă (în aceeași grupă mai figurează băieșul și nămolarul). La gradația 0, salariul de bază merge de la ${lei(baza(sIng, v))} la ${lei(baza(sInf, v))} lei brut:

| Funcția | Coeficient | Salariu de bază, gradația 0 (lei) | Cu peste 20 de ani vechime (lei) | Net la gradația 0 (lei) |
${tabelSanitar}

Netul e calculat cu regulile fiscale de azi: 25% CAS, 10% CASS și 10% impozit pe venit, cu deducerea personală din Codul fiscal (art. 77), fără persoane în întreținere. Deducerea personală se acordă doar până la un brut de ${lei(SAL_MIN_BRUT + 2000)} lei (salariul minim de ${lei(SAL_MIN_BRUT)} lei + 2.000 de lei), așa că ${cuDeducere === toate.length ? "la toate rândurile din acest ghid ea se aplică" : cuDeducere === 0 ? "la toate rândurile din acest ghid e zero" : `ea se aplică la ${cuDeducere} din ${toate.length} rânduri din acest ghid, iar la celelalte e zero`}.

## Ce schimbă faptul că lucrezi în asistență socială?
În unitățile de asistență socială (punctul 3 din Anexa II) coeficienții sunt mai mici decât în unitățile sanitare, pentru aceleași funcții. La gradația 0, salariul de bază merge de la ${lei(baza(aIng, v))} la ${lei(baza(aInf, v))} lei brut:

| Funcția | Coeficient | Salariu de bază, gradația 0 (lei) | Cu peste 20 de ani vechime (lei) | Net la gradația 0 (lei) |
${tabelSocial}

Aceeași infirmieră ar avea așadar ${lei(baza(sInf, v) - baza(aInf, v))} lei brut mai mult pe lună într-o unitate sanitară decât într-una de asistență socială, la gradația 0. Pentru asistentul social, cu rândurile lui, vezi [ghidul despre salariul asistentului social](/ghiduri/salariu-asistent-social-noua-lege).

## Cât contează vechimea în muncă?
Vechimea în muncă aduce gradații care se aplică succesiv peste salariul din grilă (art. 13 din proiect): +7,5% după 3 ani, apoi câte +5%, +5%, +2,5% și +2,5%. Pentru infirmiera din unitățile sanitare:

| Gradația | Vechime în muncă | Creștere | Salariu de bază (lei) | Net (lei) |
${grad}

Gradația vine din vechime, nu din funcție: o infirmieră cu peste 20 de ani vechime ajunge la ${lei(baza(sInf, v, g5))} lei brut, față de ${lei(baza(sInf, v))} lei la începutul carierei.

## Ce s-a schimbat între cele trei variante ale proiectului?
Ministerul Muncii a publicat trei variante: ${VARIANTE.map((x) => `${x.eticheta} (valoarea de referință ${lei(x.valoareReferinta)} lei)`).join(", ")}. Salariul de bază la gradația 0, pe aceleași rânduri din grilă:

| Funcția | ${VARIANTE.map((x) => x.eticheta).join(" | ")} |
${comparatie}

Rândurile sunt potrivite între variante după codul funcției din grilă; un „—” înseamnă că rândul nu există în acea variantă. ${frazaVariante}

## Ce e diferit pentru spitale în varianta din 20 august?
În varianta din 20 august, coeficienții din grilă sunt cei pentru unitățile sanitare din **categoria de referință** (tabelul o numește categoria II, textul anexei o numește categoria III). Proiectul împarte unitățile în 6 categorii și adaugă factori de multiplicare pe grupe de personal, stabiliți prin hotărâre de guvern. Până la acea hotărâre, salariul exact într-un spital de altă categorie nu poate fi calculat: cifrele de aici sunt pentru categoria de referință.

## Ce sporuri se adaugă peste salariul de bază?
Sporurile specifice sănătății sunt în Anexa II, capitolul II. În calculator le poți adăuga pe cele pe care le primești: munca în ture sau, dacă nu faci toate turele, orele de noapte, orele lucrate în weekend și de sărbători, gărzile și sporurile pentru condiții de muncă (care nu se cumulează între ele).

Plafonul de 20% al sporurilor se calculează pe ordonatorul principal de credite, nu pe fiecare angajat (art. 21 alin. (2)): cât timp media pe instituție nu trece de plafon, un angajat poate avea sporuri de peste 20% din salariul lui.

## Ce se întâmplă dacă noul salariu e mai mic decât cel de acum?
Proiectul prevede o diferență salarială tranzitorie (${v.articolDiferentaTranzitorie} în varianta din ${v.eticheta}), raportată la salariul din ${v.referintaDiferentaTranzitorie}: dacă salariul pe legea nouă iese mai mic, diferența se plătește în continuare. Calculatorul o estimează în modul ghidat, pornind de la salariul tău de acum.

## Cât câștigă azi o infirmieră?
Pe legea în vigoare (Legea 153/2017), salariile reale depind de spital, de sporuri și de vechime. Salariile plătite efectiv, din listele publicate de spitalele publice, sunt pe [romaniatransparenta.eu/registre/spitale/salarii](https://romaniatransparenta.eu/registre/spitale/salarii). Pentru salariul tău pe proiect, cu gradație, sporuri și net, folosește [calculatorul](/). Pentru personalul cu studii superioare, vezi [ghidul despre salariul asistentului medical](/ghiduri/salariu-asistent-medical-noua-lege).

> Atenție: legea nu a fost adoptată. ${STADIU_TEXT} Cifrele de mai sus arată ce prevede proiectul, nu salariile în vigoare.

Actualizat la 24 decembrie 2026.`;

  return {
    slug: "salariu-infirmiera",
    categorie: "Ghid",
    titlu: "Salariu infirmieră pe noua lege: cât ar fi, cu net și gradații",
    titluMeta: "Salariu infirmieră pe noua lege: cât ar fi, cu net",
    descriere: `Salariul infirmierei, îngrijitoarei și brancardierului în proiectul din ${v.eticheta}: de la ${lei(min)} la ${lei(max)} lei brut, cu net, gradații și comparația variantelor.`,
    cuvantCheie: "salariu infirmiera noua lege",
    raspuns,
    peScurt: [
      `Infirmieră în unitate sanitară: ${lei(baza(sInf, v))} lei brut la gradația 0, ${lei(net(baza(sInf, v), v))} lei net fără sporuri; debutantă: ${lei(baza(sDeb, v))} lei brut.`,
      `Brancardier, îngrijitoare, spălătoreasă (unități sanitare): ${lei(baza(sIng, v))} lei brut la gradația 0.`,
      `În asistență socială coeficienții sunt mai mici: infirmieră ${lei(baza(aInf, v))} lei brut, îngrijitoare ${lei(baza(aIng, v))} lei.`,
      `Cu peste 20 de ani vechime, infirmiera din unitatea sanitară ajunge la ${lei(baza(sInf, v, g5))} lei brut (gradațiile din art. 13).`,
      `Coeficienții din ${v.eticheta} sunt pentru spitalele din categoria de referință; celelalte categorii depind de o hotărâre de guvern.`,
    ],
    publicat: "2026-12-01",
    actualizat: "2026-12-24",
    corp,
    faq: [
      {
        q: "Cât ar câștiga o infirmieră pe noua lege a salarizării?",
        a: `În varianta din ${v.eticheta}: ${lei(baza(sInf, v))} lei brut la gradația 0 într-o unitate sanitară și ${lei(baza(aInf, v))} lei într-una de asistență socială, fără sporuri. Proiectul nu a fost adoptat.`,
      },
      {
        q: "Cât ar câștiga un brancardier sau o îngrijitoare?",
        a: `Grila unităților sanitare are un rând comun pentru brancardier, îngrijitoare și spălătoreasă: coeficient ${coef(sIng.coeficient)}, adică ${lei(baza(sIng, v))} lei brut la gradația 0 și ${lei(baza(sIng, v, g5))} lei cu peste 20 de ani vechime.`,
      },
      {
        q: "De ce diferă salariul infirmierei între spital și asistență socială?",
        a: `Grila are rânduri separate pentru fiecare tip de unitate, cu coeficienți diferiți: ${coef(sInf.coeficient)} în unitățile sanitare și ${coef(aInf.coeficient)} în asistența socială pentru infirmieră.`,
      },
      {
        q: "Se aplică noile salarii din 2026?",
        a: `Nu încă. Proiectul nu a fost adoptat. Varianta din ${v.eticheta} prevede intrarea în vigoare pe ${v.intrareInVigoareText} (${v.articolIntrareInVigoare}), dar doar dacă legea e votată și promulgată.`,
      },
      {
        q: "Sporurile se adaugă la salariul din grilă?",
        a: "Da. Grila dă salariul de bază; sporurile pentru ture, weekend, gărzi și condiții de muncă se calculează separat, după regulile din Anexa II. Plafonul de 20% se verifică pe instituție, nu pe persoană.",
      },
    ],
    surse: [
      ...v.surse.map((s) => ({ titlu: s.titlu, url: s.url.startsWith("/") ? `${SITE_URL}${s.url}` : s.url })),
      { titlu: "Anexa II, capitolul II: reglementări specifice sănătății (docx, copie locală)", url: `${SITE_URL}/sources/ANEXA-II-Cap-II-REGLEMENTARI-specifice-varianta-20-mai-2026.docx` },
      { titlu: "Codul fiscal, Legea 227/2015 (Portal legislativ)", url: "https://legislatie.just.ro/Public/DetaliiDocument/171282", nota: "art. 77 (deducerea personală), art. 78 (impozitul), art. 138 (CAS), art. 156 (CASS)" },
    ],
    legaturi: [
      ["/grila/sanatate-asistenta-sociala", "Grila completă a sănătății și asistenței sociale (Anexa II)"],
      ["/", "Calculatorul: salariul tău, cu gradație, sporuri și net"],
      ["/ghiduri/salariu-asistent-medical-noua-lege", "Cât ar câștiga un asistent medical"],
    ],
  };
}
