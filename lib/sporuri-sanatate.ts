// Sporurile din sănătate (Anexa II cap. II) diferă de la o variantă de proiect la alta.
// SPORURI_STANDARD (lib/tax.ts) ține forma din mai. Aici stau diferențele din iulie și august.
//
// Temeiuri:
//  - mai: public/sources/ANEXA-II-Cap-II-REGLEMENTARI-specifice-varianta-20-mai-2026.docx, art. 1-7 și 14;
//  - august: public/sources/Anexa-II-cap-II-20-august-2026.pdf, art. 1-3, 7 și 13. Fișierul vine de la
//    https://medic24.ro/noua-lege-a-salarizarii-ce-prevede-ultima-varianta-pentru-sanatate/ ; legea publicată în
//    același loc are aceeași amprentă sha256 ca Proiect-lege-20-august-2026.pdf din depozit;
//  - iulie: anexa oficială nu e în depozit. Procentele sunt cele citate din text de două publicații:
//    https://www.digi24.ro/digieconomic/consumer/noua-lege-a-salarizarii-in-sanatate-sporuri-mai-mari-pentru-ture-si-garzi-bonusul-pentru-munca-in-weekend-creste-la-30-110671
//    https://medic24.ro/noua-lege-a-salarizarii-in-sanatate-cum-ar-urma-sa-fie-platite-turele-garzile-si-munca-in-weekend/
//    Ce nu apare acolo rămâne ca în mai și e marcat `nesigur`.
//
// Modulul importă doar tipuri, ca testele să-l poată rula direct cu Node.
import type { Spor } from "./tax";

const GRUP_CONDITII = "sanatate-conditii-art7";

const NESIGUR_IULIE_SECTII =
  "Procentul e cel citat de Digi24 și Medic24 din textul din 17 iulie. Nu avem anexa oficială, deci nu știm sigur ce secții intră aici.";
const NESIGUR_IULIE_CA_IN_MAI =
  "Nu avem anexa oficială din iulie. Am păstrat procentul din varianta din mai.";

type Schimbari = {
  /** Câmpuri înlocuite, pe id-ul sporului. */
  inlocuiri: Record<string, Partial<Spor>>;
  /** Sporuri noi, puse imediat după sporul cu id-ul din cheie. */
  adaugate: Record<string, Spor[]>;
};

const AUGUST: Schimbari = {
  inlocuiri: {
    "tura-sanatate": {
      nume: "Lucru în ture (15%)",
      valoare: 15,
      descriere:
        "Pentru cine face în fiecare lună toate cele trei ture de 8 ore sau ambele ture de 12 ore. Se dă în locul sporului de noapte, nu pe lângă el. Anexa II, cap. II, art. 1.",
    },
    "weekend-sanatate": {
      nume: "Ore în weekend și de sărbători, în program (+40%)",
      valoare: 40,
      descriere:
        "Orele din programul tău normal care cad sâmbăta, duminica sau de sărbători se plătesc cu 40% mai mult. Se calculează doar pe orele scrise de tine. Anexa II, cap. II, art. 2.",
    },
    "garzi-medic": {
      nume: "Gărzi de urgență în zile lucrătoare (tarif orar întreg)",
      descriere:
        "Pentru personal sanitar cu studii superioare, gărzi în afara normei de la funcția de bază. Ora de gardă se plătește cât ora de program. Anexa II, cap. II, art. 3 alin. (1).",
    },
    "garzi-weekend-sanatate": {
      nume: "Gărzi de urgență în weekend și de sărbători (130% din tariful orar)",
      valoare: 130,
      descriere:
        "Gărzi în afara normei, sâmbăta, duminica și de sărbători: tariful orar plus 30%. Anexa II, cap. II, art. 3 alin. (2).",
    },
    "garda-domiciliu-sanatate": {
      nume: "Gardă la domiciliu (40% din tariful orar)",
      valoare: 40,
      descriere:
        "Pentru medicii chemați de acasă la urgențe: 40% din tariful orar, pentru orele în care sunt de gardă la domiciliu. Anexa II, cap. II, art. 3 alin. (4).",
    },
    "periculoase-nivel-1-sanatate": {
      nume: "Condiții deosebit de periculoase, nivelul I (40–55%)",
      valoare: 40,
      maxim: 55,
      descriere:
        "UPU, SMURD, CPU, ATI, terapie intensivă și acută, anatomie patologică, medicină legală, cardiologie și radiologie intervențională, prelevare și transplant de organe. Pornim de la minimul de 40%. Anexa II, cap. II, art. 7 alin. (1) lit. a).",
    },
    "periculoase-nivel-2-sanatate": {
      nume: "Condiții deosebit de periculoase, nivelul II (30–50%)",
      valoare: 30,
      maxim: 50,
      descriere:
        "Psihiatrie, TBC, SIDA, leprozerii, recuperare neurologică, ambulanță, USTACC, secții de transplant, arși, oncologie, radioterapie, hematologie oncologică, camera de gardă, chirurgie plastică, transfuzii, bloc operator, unități de AVC acut, genetică medicală și altele. Pornim de la minimul de 30%. Anexa II, cap. II, art. 7 alin. (1) lit. b).",
    },
    "tesa-leprozerii-sanatate": {
      nume: "Personal nemedical din TBC, psihiatrie, boli infecțioase, leprozerii (până la 20%)",
      descriere:
        "Pentru angajații care nu sunt personal medical, dar lucrează în aceste unități. Anexa II, cap. II, art. 7 alin. (1) lit. c).",
    },
    "neonatologie-laborator-sanatate": {
      nume: "Neonatologie, săli de naștere, laboratoare de analize (10–20%)",
      valoare: 10,
      maxim: 20,
      exclusDsp: true,
      descriere:
        "Condiții periculoase. Pornim de la minimul de 10%. Anexa II, cap. II, art. 7 alin. (1) lit. d).",
    },
    radiatii: {
      nume: "Lucru cu surse de radiații (5–20%)",
      valoare: 5,
      groupExclusiv: GRUP_CONDITII,
      exclusDsp: true,
      descriere:
        "Alege categoria de risc radiologic. Nu se adună cu celelalte sporuri pentru condiții. Excepție: radiologia intervențională în săli de operații, pe care calculatorul nu o adună. Anexa II, cap. II, art. 7 alin. (1) lit. d) și alin. (4).",
      optiuni: [
        { label: "Categoria I (5%)", valoare: 5 },
        { label: "Categoria II (10%)", valoare: 10 },
        { label: "Categoria III (15%)", valoare: 15 },
        { label: "Categoria IV (20%)", valoare: 20 },
      ],
    },
    "conditii-grele-sanatate": {
      nume: "Condiții grele și deosebite de muncă (5–10%)",
      valoare: 5,
      maxim: 10,
      exclusDsp: false,
      descriere:
        "Se dă doar pentru timpul lucrat în acele condiții. Pornim de la minimul de 5%. Anexa II, cap. II, art. 7 alin. (1) lit. e).",
    },
    "izolare-sanatate": {
      nume: "Localități izolate sau lipsă de specialiști (5–15%)",
      valoare: 5,
      maxim: 15,
      descriere:
        "Unități din localități izolate, la altitudine, cu drumuri grele, sau unde lipsesc specialiști. Pornim de la minimul de 5%. Unitățile se stabilesc prin hotărâre de Guvern. Anexa II, cap. II, art. 7 alin. (3).",
    },
    "periculoase-asistenta-sociala": {
      descriere:
        "Centre de recuperare neuropsihiatrică și unități de asistență socială cu bolnavi de TBC sau SIDA. Se dă doar pentru timpul lucrat acolo. Anexa II, cap. II, art. 13 alin. (1) lit. a).",
    },
    "al-doilea-copil-plasament": {
      descriere:
        "Pentru asistenții maternali profesioniști, la al doilea copil în plasament. Anexa II, cap. II, art. 13 alin. (1) lit. d).",
    },
    "continuitate-maternali": {
      descriere:
        "Pentru asistenții maternali profesioniști, ca munca să nu se întrerupă. Anexa II, cap. II, art. 13 alin. (1) lit. e).",
    },
  },
  adaugate: {
    "garzi-weekend-sanatate": [
      {
        id: "garzi-monitorizare-sanatate",
        nume: "Gărzi de monitorizare în zile lucrătoare (75% din tariful orar)",
        tip: "procent",
        valoare: 75,
        inclusInPlafon20: false,
        descriere: "75% din tariful gărzii de urgență. Anexa II, cap. II, art. 3 alin. (1).",
        aplicabilAnexe: ["II"],
        inputKind: "orar",
        unitateOre: "ore de monitorizare / lună",
      },
      {
        id: "garzi-monitorizare-weekend-sanatate",
        nume: "Gărzi de monitorizare în weekend și de sărbători (tarif orar întreg)",
        tip: "procent",
        valoare: 100,
        inclusInPlafon20: false,
        descriere: "Se plătesc cu tariful orar, fără adaos. Anexa II, cap. II, art. 3 alin. (3).",
        aplicabilAnexe: ["II"],
        inputKind: "orar",
        unitateOre: "ore de monitorizare în weekend / lună",
      },
    ],
    "periculoase-nivel-2-sanatate": [
      {
        id: "periculoase-nivel-3-sanatate",
        nume: "Condiții deosebit de periculoase, nivelul III (15–30%)",
        tip: "procent",
        valoare: 15,
        maxim: 30,
        inclusInPlafon20: true,
        descriere:
          "Dializă, îngrijiri paliative, neurologie, neurochirurgie, endoscopie intervențională, boli infecțioase, secții de chirurgie, ortopedie, urologie, cabinete de psihiatrie, centre de sănătate mintală, gastroenterologie, prevenirea infecțiilor din spital. Pornim de la minimul de 15%. Anexa II, cap. II, art. 7 alin. (1) lit. c).",
        aplicabilAnexe: ["II"],
        groupExclusiv: GRUP_CONDITII,
      },
    ],
  },
};

const IULIE: Schimbari = {
  inlocuiri: {
    "tura-sanatate": {
      nume: "Lucru în ture (15%)",
      valoare: 15,
      descriere:
        "Pentru cine lucrează în ture, în unități unde activitatea nu se oprește. Se dă în locul sporului de noapte, nu pe lângă el.",
    },
    "weekend-sanatate": {
      nume: "Ore în weekend și de sărbători, în program (+30%)",
      valoare: 30,
      descriere:
        "Orele din programul tău normal care cad sâmbăta, duminica sau de sărbători se plătesc cu 30% mai mult. Se calculează doar pe orele scrise de tine. Anexa II, cap. II, art. 2.",
    },
    "garzi-weekend-sanatate": {
      nume: "Gărzi de urgență în weekend și de sărbători (120% din tariful orar)",
      valoare: 120,
      descriere: "Gărzi în afara normei, sâmbăta, duminica și de sărbători: tariful orar plus 20%.",
    },
    "garda-domiciliu-sanatate": {
      nume: "Gardă la domiciliu (40% din tariful orar)",
      valoare: 40,
      descriere:
        "Pentru medicii chemați de acasă la urgențe: 40% din tariful orar, pentru orele în care sunt de gardă la domiciliu.",
    },
    "periculoase-nivel-1-sanatate": {
      nume: "Condiții deosebit de periculoase, nivelul I (până la 50%)",
      valoare: 50,
      descriere: "Nivelul cel mai mare din varianta din iulie. Nu se adună cu celelalte sporuri pentru condiții.",
      nesigur: NESIGUR_IULIE_SECTII,
    },
    "periculoase-nivel-2-sanatate": {
      nume: "Condiții deosebit de periculoase, nivelul II (până la 30%)",
      valoare: 30,
      descriere: "Al doilea nivel din varianta din iulie. Nu se adună cu celelalte sporuri pentru condiții.",
      nesigur: NESIGUR_IULIE_SECTII,
    },
    "neonatologie-laborator-sanatate": {
      nume: "Condiții periculoase (până la 15%)",
      descriere: "În varianta din mai, aici intrau neonatologia, sălile de naștere și laboratoarele de analize.",
      nesigur: NESIGUR_IULIE_SECTII,
    },
    "tesa-leprozerii-sanatate": { nesigur: NESIGUR_IULIE_CA_IN_MAI },
    radiatii: { nesigur: NESIGUR_IULIE_CA_IN_MAI },
  },
  adaugate: {
    "garzi-weekend-sanatate": [
      {
        id: "garzi-monitorizare-sanatate",
        nume: "Gărzi de monitorizare în zile lucrătoare (75% din tariful orar)",
        tip: "procent",
        valoare: 75,
        inclusInPlafon20: false,
        descriere: "75% din tariful gărzii de urgență.",
        aplicabilAnexe: ["II"],
        inputKind: "orar",
        unitateOre: "ore de monitorizare / lună",
      },
      {
        id: "garzi-monitorizare-weekend-sanatate",
        nume: "Gărzi de monitorizare în weekend și de sărbători (tarif orar întreg)",
        tip: "procent",
        valoare: 100,
        inclusInPlafon20: false,
        descriere: "Se plătesc cu tariful orar, fără adaos.",
        aplicabilAnexe: ["II"],
        inputKind: "orar",
        unitateOre: "ore de monitorizare în weekend / lună",
      },
    ],
  },
};

const SCHIMBARI: Record<string, Schimbari> = {
  "2026-07-17": IULIE,
  "2026-08-20": AUGUST,
};

/** Lista de sporuri pentru o variantă de proiect. Restul anexelor rămân neschimbate. */
export function sporuriPeVarianta(standard: Spor[], variantaId: string): Spor[] {
  const s = SCHIMBARI[variantaId];
  if (!s) return standard;
  return standard.flatMap((sp) => [
    s.inlocuiri[sp.id] ? { ...sp, ...s.inlocuiri[sp.id] } : sp,
    ...(s.adaugate[sp.id] ?? []),
  ]);
}

/**
 * Id-urile de debifat când se bifează `id`: celelalte sporuri din același grup exclusiv
 * (ex. noapte și ture; nivelurile de condiții din art. 7).
 */
export function sporuriIncompatibile(lista: Spor[], id: string): string[] {
  const grup = lista.find((s) => s.id === id)?.groupExclusiv;
  if (!grup) return [];
  return lista.filter((s) => s.id !== id && s.groupExclusiv === grup).map((s) => s.id);
}
