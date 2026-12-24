// Denumirile din grilele oficiale au note de subsol („*3)", „**)", „1*)") și prescurtări.
// Pe ecran arătăm denumirea curată; nota se explică separat. Datele brute rămân neatinse.
// Fără importuri, ca testele și scripturile să poată folosi modulul direct cu Node.

// „*3)", „**)", „*)", „* 6)", „1*)", „1)", „2)" lipite de un cuvânt sau după spațiu.
// „(minim)", „(categoria I)" nu se potrivesc: acolo paranteza se deschide înainte.
// Fără lookbehind: iPhone-urile cu iOS sub 16.4 nu îl știu și ar pica toată pagina.
const RE_NOTA = /\*+\s?\d*\s?\)|\*+\s?\d+(?![\d.,])|\b\d\*+\s?\)|([a-zăâîșțşţ]\s?)\d\)|\*+(?=\s|$)/giu;

/** Denumirea fără semnele notelor de subsol. */
export function numeCurat(text: string): string {
  return text
    .replace(RE_NOTA, (_, litera?: string) => `${litera ?? ""} `)
    .replace(/\s+([,;.)])/g, "$1")
    .replace(/([,;])(?=\S)/g, "$1 ")
    .replace(/(\d), (\d)/g, "$1,$2")
    .replace(/\(\s+/g, "(")
    .replace(/\s+/g, " ")
    .replace(/^[\s,;]+|[\s,;]+$/g, "");
}

/** Numele foii din xlsx, fără spațiile în plus (în fișiere apare și „II CI 2  "). */
export const cheieFoaie = (foaie: string): string => foaie.replace(/\s+/g, " ").trim();

/** Cheia unei note: numărul ei sau, fără număr, stelele („*", „**"). */
export function cheieNota(semn: string): string {
  return /\d+/.exec(semn)?.[0] ?? "*".repeat((semn.match(/\*/g) ?? []).length);
}

/** Cheile notelor dintr-o denumire, în ordine: „Şofer *9)*10)" → ["9", "10"]. */
export function noteDin(text: string): string[] {
  return [...new Set((text.match(RE_NOTA) ?? []).map(cheieNota))];
}

const STUDII: Record<string, string> = {
  S: "superioare",
  SSD: "superioare de scurtă durată",
  PL: "postliceale",
  M: "medii",
  G: "generale",
};

/** „SSD" → „superioare de scurtă durată"; „M;G" → „medii sau generale". */
export function studiiInCuvinte(cod: string): string {
  const t = cod.trim();
  if (!t) return "";
  const [baza, ...rest] = t.split("+");
  const parti = baza.split(/[\/;,]/).map((x) => x.trim()).filter(Boolean);
  if (!parti.length || !parti.every((p) => STUDII[p])) {
    // „Şcoală maiştri + Licenţă", „M + Licență sau Şcoală profesionala": doar prima literă se poate traduce
    const prima = STUDII[baza.trim()];
    return prima ? [prima, ...rest.map((x) => x.trim().toLowerCase())].join(" + ") : t.toLowerCase();
  }
  return [parti.map((p) => STUDII[p]).join(" sau "), ...rest.map((x) => x.trim().toLowerCase())].join(" + ");
}

/** Prescurtările care rămân în denumirile oficiale, cu înțelesul lor. */
export const PRESCURTARI: Record<string, string> = {
  CFM: "cultură fizică medicală",
  BFT: "balneofizioterapie",
  DDD: "dezinfecție, dezinsecție și deratizare",
  ICCJ: "Înalta Curte de Casație și Justiție",
  PICCJ: "Parchetul de pe lângă Înalta Curte de Casație și Justiție",
  ISJ: "inspectoratul școlar județean",
  ONRC: "Oficiul Național al Registrului Comerțului",
  ORCT: "oficiul registrului comerțului de pe lângă tribunal",
};

/** Prescurtările dintr-o denumire: „Profesor CFM" → [["CFM", "cultură fizică medicală"]]. */
export function prescurtariDin(text: string): [string, string][] {
  return Object.entries(PRESCURTARI).filter(([k]) => new RegExp(`(^|[^A-Za-z])${k}([^A-Za-z]|$)`).test(text));
}
