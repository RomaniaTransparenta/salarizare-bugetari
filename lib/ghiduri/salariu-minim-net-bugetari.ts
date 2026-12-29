/**
 * Ghid: salariul minim net în 2026 și ce înseamnă pentru bugetari. Salariul minim brut vine din lib/tax.ts
 * (SAL_MIN_BRUT, HG 146/2026); netul și rândurile de comparație se calculează cu calcBrut() (aceleași reguli
 * ca în calculator); numărul de funcții sub salariul minim vine din seturile variantelor (lib/variants-data.ts).
 */
import { VARIANTE, VARIANTA_IMPLICITA, getVarianta } from "../variants";
import { getFunctii } from "../variants-data";
import { calcBrut, SAL_MIN_BRUT } from "../tax";
import { SITE_URL, de } from "../seo";
import { STADIU_TEXT } from "../stadiu";
import type { Ghid } from "./tip";

const lei = (n: number) => n.toLocaleString("ro-RO");

export function ghid(): Ghid {
  const v = getVarianta(VARIANTA_IMPLICITA);
  const calc = (brut: number) =>
    calcBrut({ salariuBaza: brut, sporuri: [], valoareReferinta: v.valoareReferinta });
  const m = calc(SAL_MIN_BRUT);
  if (m.salariuNet <= 0 || m.salariuNet >= SAL_MIN_BRUT) throw new Error("salariu minim net: calcul nerezonabil");

  const trepte = [SAL_MIN_BRUT, 5000, 6000, SAL_MIN_BRUT + 2000, 8000, 10000];
  const tabelNet = trepte.map((b) => {
    const r = calc(b);
    return `| ${lei(b)} | ${lei(r.cas)} | ${lei(r.cass)} | ${lei(r.impozit)} | ${lei(r.salariuNet)} |`;
  });
  const peste = calc(SAL_MIN_BRUT + 2001);

  const pe = VARIANTE.map((x) => {
    const r = getFunctii(x.id).filter((e) => e.anexa !== "IX" && e.coeficient > 0);
    const sub = r.filter((e) => e.coeficient * x.valoareReferinta < SAL_MIN_BRUT);
    const cel = sub.length ? Math.min(...sub.map((e) => e.coeficient * x.valoareReferinta)) : 0;
    return { x, total: r.length, sub: sub.length, cel: Math.ceil(cel) };
  });
  const pv = pe.find((p) => p.x.id === v.id)!;
  const tabelVariante = pe.map(
    (p) => `| ${p.x.eticheta} | ${lei(p.x.valoareReferinta)} | ${lei(p.sub)} din ${lei(p.total)} | ${p.sub ? lei(p.cel) : "–"} |`,
  );

  const raspuns = `Salariul minim brut pe țară este de ${lei(SAL_MIN_BRUT)} lei din 1 iulie 2026 (HG 146/2026), iar netul lui, calculat cu regulile fiscale de azi, este de ${lei(m.salariuNet)} lei pe lună, fără persoane în întreținere. Bugetarii nu au un minim separat: legea de azi și proiectul noii legi se raportează la același salariu minim.`;

  const corp = `## Cât este salariul minim net în 2026?
Salariul minim brut pe țară este ${lei(SAL_MIN_BRUT)} lei din 1 iulie 2026, conform HG 146/2026. La acest brut, netul este ${lei(m.salariuNet)} lei: din brut se scad CAS (25%, ${lei(m.cas)} lei) și CASS (10%, ${lei(m.cass)} lei), iar impozitul de 10% se calculează după deducerea personală, ${lei(m.impozit)} lei.

Cifra de mai sus e un calcul pentru un angajat cu normă întreagă, fără persoane în întreținere, fără sporuri și fără alte deduceri. Pe fluturaș, netul tău poate diferi dacă ai copii, ai sub 26 de ani sau ai alte elemente de venit. Ca să vezi cazul tău, folosește [calculatorul](/).

## Cum se trece de la brut la net?
Pașii sunt aceiași pentru orice salariu din sectorul bugetar:

1. Se pornește de la brutul lunar (pentru minim: ${lei(SAL_MIN_BRUT)} lei).
2. Se scade CAS, 25% din brut (Codul fiscal, art. 138 și 139).
3. Se scade CASS, 10% din brut (art. 156 și 157).
4. Din ce rămâne se scade deducerea personală (art. 77), dacă brutul se încadrează în limita ei.
5. Impozitul este 10% din venitul rămas (art. 78); netul este brutul minus CAS, CASS și impozit.

## Cât net ar fi la alte salarii brute?
Tabelul arată același calcul pentru câteva salarii brute, la o normă întreagă și fără persoane în întreținere. Valorile sunt calculate cu aceeași funcție ca în calculator.

| Brut (lei) | CAS (lei) | CASS (lei) | Impozit (lei) | Net (lei) |
|---|---|---|---|---|
${tabelNet.join("\n")}

Deducerea personală (art. 77) se acordă doar până la un brut egal cu salariul minim plus 2.000 de lei, adică ${lei(SAL_MIN_BRUT + 2000)} lei. Peste salariul minim ea scade treptat, cu 0,5 puncte procentuale din salariul minim pentru fiecare tranșă de 50 de lei, iar pentru cine nu are persoane în întreținere ajunge la zero chiar la ${lei(SAL_MIN_BRUT + 2000)} lei. De aceea impozitul crește mai repede decât brutul: la ${lei(SAL_MIN_BRUT)} lei brut este ${lei(m.impozit)} lei, iar la ${lei(SAL_MIN_BRUT + 2001)} lei brut, ${lei(peste.impozit)} lei.

## Ce se întâmplă cu bugetarii al căror salariu de bază iese sub minim?
Se plătește salariul minim. Proiectul noii legi prevede la art. 10 alin. (8) că, dacă salariul de bază din grilă iese sub salariul minim brut pe țară, se acordă o sumă egală cu acesta. În grilă, salariul de bază este coeficientul funcției înmulțit cu valoarea de referință; când produsul e mai mic decât ${lei(SAL_MIN_BRUT)} lei, diferența se completează.

| Varianta proiectului | Valoarea de referință (lei) | Funcții cu coeficient × valoare sub minim | Cel mai mic produs (lei) |
|---|---|---|---|
${tabelVariante.join("\n")}

În varianta din ${v.eticheta}, ${lei(pv.sub)} din ${lei(pv.total)} de funcții din grilă (fără Anexa IX, a demnitarilor, care are coeficienți eșalonați pe ani) au produsul sub salariul minim. Pentru ele, banii primiți nu coboară sub ${lei(SAL_MIN_BRUT)} lei brut, adică sub ${lei(m.salariuNet)} lei net. Pentru restul funcțiilor, grila dă salariul direct. Cauți o funcție anume? Rândurile sunt în [grilele de salarizare](/grila), pe anexe.

## Se aplică salariul minim și pe legea de azi?
Salariul minim brut pe țară se stabilește prin hotărâre de guvern (HG 146/2026), nu prin legea salarizării, deci ${lei(SAL_MIN_BRUT)} lei este valoarea în vigoare indiferent de soarta proiectului. Regula completării până la minim pentru grila bugetarilor apare în textul proiectului, la art. 10 alin. (8); calculatorul o aplică. Legea în vigoare rămâne Legea 153/2017.

## Salariul minim din 2027 este deja stabilit?
Nu am în sursele acestui site un salariu minim pentru 2027, așa că nu folosim o cifră. Calculele din acest ghid și din calculator folosesc salariul minim în vigoare, ${lei(SAL_MIN_BRUT)} lei. Când se stabilește o valoare nouă, ghidul se recalculează odată cu datele.

## Greșeli frecvente
- **Confunzi minimul brut cu cel net:** ${lei(SAL_MIN_BRUT)} lei este brutul; în mână ajung ${lei(m.salariuNet)} lei, în condițiile de mai sus.
- **Aplici netul de la minim la orice salariu:** deducerea personală scade treptat peste minim și dispare la ${lei(SAL_MIN_BRUT + 2000)} lei brut, deci procentul din brut care ajunge net scade pe măsură ce salariul crește.
- **Crezi că proiectul noii legi schimbă minimul:** nu îl schimbă. Salariul minim se stabilește prin hotărâre de guvern, separat de legea salarizării.
- **Uiți sporurile și gradațiile:** ele se adaugă peste salariul de bază; la un salariu de bază completat până la minim, sporurile rămân calculate la salariul de bază din grilă, nu la suma de completare.

> Atenție: legea nu a fost adoptată. ${STADIU_TEXT} Salariul minim de ${lei(SAL_MIN_BRUT)} lei este în vigoare, dar grilele din proiect nu se aplică.

Actualizat la 29 decembrie 2026.`;

  return {
    slug: "salariu-minim-net-bugetari",
    categorie: "Ghid",
    titlu: `Salariul minim net 2026: ${lei(m.salariuNet)} lei, și ce înseamnă pentru bugetari`,
    titluMeta: "Salariul minim net 2026 și bugetarii: cât rămâne în mână",
    descriere: `Salariul minim brut din 2026 este ${lei(SAL_MIN_BRUT)} lei, adică ${lei(m.salariuNet)} lei net. Cum se calculează, la ce funcții bugetare se aplică și ce nu se știe încă.`,
    cuvantCheie: "salariul minim net pe economie 2026",
    raspuns,
    peScurt: [
      `Salariul minim brut pe țară: ${lei(SAL_MIN_BRUT)} lei din 1 iulie 2026 (HG 146/2026).`,
      `Net: ${lei(m.salariuNet)} lei pe lună, fără persoane în întreținere, după CAS 25%, CASS 10% și impozit 10% cu deducerea personală.`,
      `În varianta din ${v.eticheta} a proiectului, ${lei(pv.sub)}${de(pv.sub)} funcții au coeficient × valoarea de referință sub minim și primesc completare până la ${lei(SAL_MIN_BRUT)} lei.`,
      `Deducerea personală scade treptat peste minim și nu se mai acordă după ${lei(SAL_MIN_BRUT + 2000)} lei brut.`,
      "Salariul minim din 2027 nu este stabilit în sursele noastre; proiectul noii legi nu a fost adoptat.",
    ],
    publicat: "2026-12-29",
    actualizat: "2026-12-29",
    corp,
    faq: [
      {
        q: "Cât este salariul minim net pe economie în 2026?",
        a: `${lei(m.salariuNet)} lei pe lună, pentru un salariu minim brut de ${lei(SAL_MIN_BRUT)} lei (HG 146/2026), fără persoane în întreținere și cu normă întreagă. Cu alte situații personale, netul diferă.`,
      },
      {
        q: "De când este salariul minim de 4.325 de lei?",
        a: "De la 1 iulie 2026, prin HG 146/2026. Calculatorul și ghidurile site-ului folosesc această valoare.",
      },
      {
        q: "Au bugetarii un salariu minim separat?",
        a: `Nu. Dacă salariul de bază din grilă iese sub salariul minim brut pe țară, proiectul noii legi prevede la art. 10 alin. (8) plata unei sume egale cu acesta (${lei(SAL_MIN_BRUT)} lei).`,
      },
      {
        q: "De ce nu rămâne același procent net din brut la orice salariu?",
        a: `Deducerea personală scade treptat peste minim și nu se mai acordă după ${lei(SAL_MIN_BRUT + 2000)} lei brut, deci raportul net/brut scade: la ${lei(SAL_MIN_BRUT)} lei brut netul este ${lei(m.salariuNet)} lei, iar la 10.000 de lei brut este ${lei(calc(10000).salariuNet)} lei.`,
      },
      {
        q: "Cât ar fi salariul minim în 2027?",
        a: "Nu putem calcula, pentru că nu este stabilit în sursele noastre. Calculele folosesc salariul minim în vigoare.",
      },
    ],
    surse: [
      ...v.surse.map((s) => ({ titlu: s.titlu, url: s.url.startsWith("/") ? `${SITE_URL}${s.url}` : s.url })),
      { titlu: "Codul fiscal, Legea 227/2015 (Portal legislativ)", url: "https://legislatie.just.ro/Public/DetaliiDocument/171282", nota: "art. 77 (deducerea personală), art. 78 (impozitul), art. 138 (CAS), art. 156 (CASS)" },
      { titlu: "Avocatnet: HG 146/2026, salariul minim brut de la 1 iulie 2026", url: "https://www.avocatnet.ro/articol_70565/Oficial-Salariul-minim-brut-pe-%C8%9Bar%C4%83-se-majoreaz%C4%83-de-la-1-iulie-la-4325-de-lei.html" },
    ],
    legaturi: [
      ["/", "Calculatorul: brut și net pe funcție, gradație și spor"],
      ["/ghiduri/cum-se-calculeaza-salariul-de-baza", "Cum se calculează salariul de bază"],
      ["/ghiduri/salarii-bugetari-2026", "Salarii bugetari 2026, pe domenii"],
      ["/grila", "Grila de salarizare, pe toate anexele"],
    ],
  };
}
