// Stadiul proiectului de lege, scris o singură dată. Paginile, ghidurile și uneltele îl iau de aici.
// Se schimbă doar cu o sursă publică, cu data ei. Verificat la 24.12.2026.
//  - 26 august: partidele nu au ajuns la consens (textul de dinainte al bannerului);
//  - 27 august: Ministerul Muncii publică forma pe care o numește finală (Edupedu);
//  - 18 decembrie: ordonanța pentru 2027 ține salariile de bază la nivelul din decembrie 2026 (Față-n față cu banii);
//  - 23 decembrie: declarația ministrului Muncii la Antena 3 CNN (Adevărul).
// Fără importuri, ca testele să-l poată citi direct cu Node.

export const STADIU_DATA = "2026-12-24";
export const STADIU_DATA_TEXT = "24 decembrie 2026";

/** O propoziție, fără linkuri: pentru ghiduri, asistent, MCP și llms.txt. */
export const STADIU_TEXT =
  "Pe 26 august 2026 partidele au anunțat că nu au ajuns la consens. Pe 23 decembrie 2026, ministrul Muncii a spus că legea ar urma să fie terminată în 2027 și aplicată din 2028.";

/** Ce lege se aplică azi. */
export const LEGEA_DE_AZI = "Legea 153/2017";

export const STADIU_SURSE = {
  minister2028: {
    titlu: "Adevărul, 23 decembrie 2026",
    url: "https://adevarul.ro/economie/salariile-bugetarilor-ar-urma-sa-creasca-din-2028-2581434.html",
  },
  forma27August: {
    titlu: "Edupedu, 31 august 2026",
    url: "https://www.edupedu.ro/ministerul-muncii-a-publicat-forma-finala-a-legii-salarizarii-unitare-salariile-sunt-de-la-1-la-8-valoarea-de-referinta-ramane-4-000-de-lei-iar-profesorii-cu-peste-30-de-ani-de-vechime-ar-primi-o-i/",
  },
  salariiSpitale: {
    titlu: "Salariile din listele spitalelor",
    url: "https://romaniatransparenta.eu/registre/spitale/salarii",
  },
  hrana: {
    titlu: "Euronews România",
    url: "https://www.euronews.ro/articole/indemnizatia-de-hrana-va-fi-inclusa-in-salariul-de-baza-al-bugetarilor-ce-se-schi",
  },
  vouchere: {
    titlu: "Wall-Street.ro",
    url: "https://www.wall-street.ro/articol/turism/voucherul-de-vacanta-redus-in-2026-ce-mai-poti-plati-cu-cei-800-de-lei-oferiti.html",
  },
  listaObligatorie: {
    titlu: "Inspecția Muncii, despre listele de salarii",
    url: "https://www.inspectiamuncii.ro/documents/66402/267197/TransparentaVeniturilorSalariale.pdf/1f4583c9-6789-42e4-a907-d4a7842117bf",
  },
} as const;
