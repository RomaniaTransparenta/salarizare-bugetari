// Căutarea funcției, așa cum o scriu oamenii: „asistentă medicală", „asistenta medicala",
// „asitenta medicala", „femeie de serviciu", „profă". Grilele oficiale folosesc aproape numai
// masculinul și denumirile din nomenclator, deci potrivirea literă cu literă nu ajunge.
//
// Cum merge: 1) scoatem diacriticele și terminațiile de gen și număr; 2) adăugăm denumirile
// uzuale (SINONIME); 3) dacă un cuvânt nu există nicăieri, îl corectăm la cel mai apropiat;
// 4) cuvintele care tot nu se găsesc le lăsăm deoparte și spunem care sunt.
// Fără importuri, ca testele să ruleze modulul direct cu Node.

export interface RandCautabil {
  functie: string;
  grad?: string;
  capitol?: string;
  subcapitol?: string;
  vechime?: string;
  cod?: string;
}

export interface RezultatCautare<T> {
  rezultate: T[];
  /** Căutarea după corectarea greșelilor, dacă am schimbat ceva. */
  corectat: string | null;
  /** Cuvintele care nu apar la nicio funcție din listă. */
  ignorate: string[];
}

export const faraDiacritice = (s: string): string =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const cuvinte = (s: string): string[] => faraDiacritice(s).split(/[^a-z0-9]+/).filter(Boolean);

const DE_LEGATURA = new Set(["de", "la", "in", "din", "cu", "si", "pe", "al", "a", "ai", "ale", "pentru", "un", "o", "sau"]);

/** Rădăcina simplă a unui cuvânt: asistentă, asistente, asistenți → „asistent". */
export function radacina(cuvant: string): string {
  const w = faraDiacritice(cuvant);
  if (w.length < 4) return w;
  let r = w
    .replace(/(elor|ilor|ului|ele|ile)$/, "")
    .replace(/oar(e|ea|ei|a)$/, "or")
    .replace(/oag(a|e|ei)$/, "og")
    .replace(/eas(a|ei)$/, "")
    .replace(/ese(le)?$/, "");
  if (r.length > 4) r = r.replace(/ul$/, "");
  while (r.length > 3 && /[aeiu]$/.test(r)) r = r.slice(0, -1);
  return r.length >= 3 ? r : w;
}

const radacini = (s: string): string[] => cuvinte(s).filter((w) => !DE_LEGATURA.has(w)).map(radacina);

// Denumiri uzuale → cum apar în grilă. Cheia se potrivește când toate cuvintele ei sunt în căutare.
const SINONIME_TEXT: [string, string[]][] = [
  // sănătate
  ["sora", ["asistent medical"]],
  ["sora medicala", ["asistent medical"]],
  // cele mai multe asistente din spital sunt „generaliste"; grila nu are cuvântul în denumire
  ["asistent medical generalist", ["asistent medical"]],
  ["doctor", ["medic"]],
  ["doctorita", ["medic"]],
  ...[
    "chirurg", "cardiolog", "pediatru", "ortoped", "ginecolog", "anestezist", "radiolog", "neurolog", "psihiatru",
    "oncolog", "urolog", "dermatolog", "oftalmolog", "endocrinolog", "epidemiolog", "internist", "urgentist",
    "stomatolog", "dentist", "medic familie",
  ].map((x): [string, string[]] => [x, ["medic"]]),
  ["kinetoterapeut", ["fiziokinetoterapeut", "fizioterapeut"]],
  ["kineto", ["kinetoterapeut", "fiziokinetoterapeut", "fizioterapeut"]],
  ["sofer ambulanta", ["sofer autosanitara", "ambulantier"]],
  ["ambulanta", ["ambulantier", "autosanitara"]],
  ["paramedic", ["ambulantier"]],
  ["insotitor", ["asistent personal"]],
  // învățământ
  ["prof", ["profesor"]],
  ["profa", ["profesor"]],
  ["diriginte", ["profesor"]],
  ["director scoala", ["director unitate invatamant"]],
  ["scoala", ["invatamant"]],
  ["gradinita", ["educatoare"]],
  ["asistent facultate", ["asistent universitar"]],
  // ordine publică și apărare
  ["politist", ["agent politie", "politie"]],
  ["militar", ["corespunzatoare gradului"]],
  ["jandarm", ["plutonier", "sergent", "corespunzatoare gradului"]],
  ["ofiter", ["capitan", "locotenent", "maior", "colonel"]],
  ["subofiter", ["plutonier", "sergent"]],
  ["gardian", ["agent penitenciare", "paznic"]],
  // administrație
  ["femeie serviciu", ["ingrijitor"]],
  ["curatenie", ["ingrijitor"]],
  ["menajera", ["ingrijitor"]],
  ["agent paza", ["paznic"]],
  ["conducator auto", ["sofer"]],
  ["jurist", ["consilier juridic"]],
  ["avocat", ["consilier juridic"]],
  ["functionar public", ["consilier", "referent", "inspector"]],
  ["resurse umane", ["inspector", "consilier", "referent"]],
  ["programator", ["informatician"]],
  ["it", ["informatician"]],
  ["vames", ["vamal"]],
  ["primarita", ["primar"]],
  ...["electrician", "instalator", "mecanic", "fochist", "zidar", "zugrav", "tamplar"].map(
    (x): [string, string[]] => [x, ["muncitor calificat"]],
  ),
  // cultură
  ["actrita", ["actor"]],
  ["cantaret", ["solist vocal", "artist liric"]],
  ["muzician", ["instrumentist"]],
];
const SINONIME = SINONIME_TEXT.map(([k, v]) => ({ cheie: radacini(k), valori: v.map(radacini) }));

interface Index {
  segmente: string[][];
  grad: string[];
  rest: string[];
  extra: string[];
  toate: Set<string>;
}
const MEMO = new WeakMap<object, { extra: string; index: Index }>();

// Anexa VI: fiecare denumire începe la fel; contează gradul de după.
const INCEPUT_MILITAR = /^func[tțţ]ii corespunz[aă]toare gradului de\s+/i;

function indexeaza(e: RandCautabil, extra: string): Index {
  const vechi = MEMO.get(e);
  if (vechi && vechi.extra === extra) return vechi.index;
  const index: Index = {
    // semnele notelor de subsol („*4)") nu sunt cuvinte din denumire
    segmente: e.functie.replace(INCEPUT_MILITAR, "").replace(/\*+\s?\d*\s?\)|\b\d\*+\s?\)/g, " ").split(/[;,/]/).map(radacini).filter((x) => x.length > 0),
    grad: radacini(e.grad ?? ""),
    rest: radacini([INCEPUT_MILITAR.exec(e.functie)?.[0], e.capitol, e.subcapitol, e.vechime, e.cod].filter(Boolean).join(" ")),
    extra: radacini(extra),
    toate: new Set(),
  };
  index.toate = new Set([...index.segmente.flat(), ...index.grad, ...index.rest, ...index.extra]);
  MEMO.set(e, { extra, index });
  return index;
}

// Un cuvânt scurt („I", „IT") trebuie să fie identic; unul mai lung poate fi începutul („asist").
const incepe = (cuvant: string, cautat: string) => cautat.length > 2 && cuvant.startsWith(cautat);
const potrivire = (lista: string[], cautat: string): 0 | 1 | 2 =>
  lista.includes(cautat) ? 2 : lista.some((w) => incepe(w, cautat)) ? 1 : 0;

/** Distanța de editare (literă în plus, lipsă, schimbată sau două litere inversate). */
export function distanta(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

function corecteaza(cautat: string, frecvente: Map<string, number>): string | null {
  if (cautat.length < 4 || /\d/.test(cautat)) return null;
  const prag = cautat.length <= 5 ? 1 : 2;
  let bun: string | null = null;
  let scorBun = Infinity;
  for (const [w, n] of frecvente) {
    if (w.length < 4 || Math.abs(w.length - cautat.length) > prag) continue;
    const dist = distanta(cautat, w);
    if (dist > prag) continue;
    const scor = dist + (w[0] === cautat[0] ? 0 : 0.6) - Math.min(n, 400) / 1000;
    if (scor < scorBun) [bun, scorBun] = [w, scor];
  }
  return bun;
}

/** Căutarea cu denumirile uzuale înlocuite: „profă școală" → „profesor învățământ". */
function variante(cautate: string[]): string[][] {
  let lista = [cautate];
  for (const { cheie, valori } of SINONIME) {
    const noi: string[][] = [];
    for (const c of lista) {
      if (!cheie.every((k) => c.includes(k))) continue;
      const ramase = c.filter((t) => !cheie.includes(t));
      for (const v of valori) noi.push([...new Set([...v, ...ramase])]);
    }
    lista = [...lista, ...noi].slice(0, 24);
  }
  return lista;
}

function scor(ix: Index, cautate: string[]): { gasite: number; puncte: number } {
  let gasite = 0;
  let puncte = 0;
  for (const t of cautate) {
    let p = 0;
    for (const s of ix.segmente) p = Math.max(p, [0, 6, 10][potrivire(s, t)]);
    p = Math.max(p, [0, 4, 10][potrivire(ix.grad, t)], [0, 1, 2][potrivire(ix.extra, t)], [0, 1, 2][potrivire(ix.rest, t)]);
    if (p > 0) gasite++;
    puncte += p;
  }
  // Denumirile cu multe cuvinte în plus („Asistent medical-șef pe unitate") coboară sub cele simple.
  let inPlus = 8;
  let potrivite = 0;
  for (const s of ix.segmente) {
    const n = cautate.filter((t) => potrivire(s, t) > 0).length;
    if (n === 0 || n < potrivite) continue;
    inPlus = n > potrivite ? s.length - n : Math.min(inPlus, s.length - n);
    potrivite = n;
  }
  return { gasite, puncte: puncte + potrivite - 0.5 * Math.min(Math.max(inPlus, 0), 8) };
}

/**
 * Caută în lista de funcții. Fără text, întoarce lista neschimbată.
 * `extra` dă textul suplimentar al unui rând (ex. nota de subsol „se aplică și funcțiilor de …").
 */
export function cautaFunctii<T extends RandCautabil>(
  lista: T[],
  text: string,
  extra: (e: T) => string = () => "",
): RezultatCautare<T> {
  const originale = cuvinte(text).filter((w) => !DE_LEGATURA.has(w));
  if (!originale.length) return { rezultate: lista, corectat: null, ignorate: [] };

  const indici = lista.map((e) => indexeaza(e, extra(e)));
  const frecvente = new Map<string, number>();
  for (const ix of indici) for (const w of ix.toate) frecvente.set(w, (frecvente.get(w) ?? 0) + 1);
  const vocabular = [...frecvente.keys()];
  const exista = (t: string) => frecvente.has(t) || vocabular.some((w) => incepe(w, t));
  const chei = new Set(SINONIME.flatMap((s) => s.cheie));

  let schimbat = false;
  const deCorectat = new Map(frecvente);
  for (const k of chei) if (!deCorectat.has(k)) deCorectat.set(k, 1);
  const cautate = originale.map((w) => {
    const t = radacina(w);
    if (exista(t) || chei.has(t)) return t;
    const c = corecteaza(t, deCorectat);
    if (c) schimbat = true;
    return c ?? t;
  });

  // Păstrăm variantele care lasă pe dinafară cele mai puține cuvinte.
  const candidati = variante([...new Set(cautate)]).map((c, i) => ({
    cuv: c.filter(exista),
    lipsa: c.filter((t) => !exista(t)),
    original: i === 0,
  }));
  const minLipsa = Math.min(...candidati.map((c) => c.lipsa.length));
  const buni = candidati.filter((c) => c.lipsa.length === minLipsa && c.cuv.length > 0);

  const gasite: { e: T; i: number; puncte: number }[] = [];
  for (const [i, ix] of indici.entries()) {
    let max = -Infinity;
    for (const c of buni) {
      const s = scor(ix, c.cuv);
      if (s.gasite === c.cuv.length) max = Math.max(max, s.puncte / c.cuv.length + (c.original ? 1 : 0));
    }
    if (max > -Infinity) gasite.push({ e: lista[i], i, puncte: max });
  }
  gasite.sort((a, b) => b.puncte - a.puncte || a.i - b.i);

  const lipsa = new Set(buni.length ? buni[0].lipsa : cautate);
  return {
    rezultate: gasite.map((g) => g.e),
    corectat: schimbat ? cautate.join(" ") : null,
    ignorate: originale.filter((w, i) => lipsa.has(cautate[i])),
  };
}
