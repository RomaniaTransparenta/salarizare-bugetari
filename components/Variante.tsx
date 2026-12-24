import { Ban, ChevronRight } from "lucide-react";
import { VARIANTE, VARIANTA_IMPLICITA } from "@/lib/variants";
import { STADIU_SURSE } from "@/lib/stadiu";

type Rand = { criteriu: string; valori: [string, string, string]; nota?: string };

// Tabelul condensat al diferențelor — verificat pe textele și xlsx-urile oficiale.
const RANDURI: Rand[] = [
  {
    criteriu: "Valoarea de referință",
    valori: ["4.100 lei (2027) — art. 35 alin. (2)", "4.100 lei (dec. 2026 + 2027) — art. 36 alin. (2)", "4.000 lei (dec. 2026 + 2027) — art. 38 alin. (3)"],
  },
  {
    criteriu: "Intrare în vigoare",
    valori: ["1 ianuarie 2027", "1 decembrie 2026", "1 decembrie 2026"],
  },
  {
    criteriu: "Gradații (art. 13)",
    valori: ["0–5: +7,5 / +5 / +5 / +2,5 / +2,5%", "identic", "identic"],
  },
  {
    criteriu: "Plafon sporuri (art. 21)",
    valori: ["20% din salariile de bază", "identic (baza include solda de grad)", "identic"],
  },
  {
    criteriu: "Coeficienți",
    valori: ["2.627 rânduri", "2.809 rânduri; circa 85% din coduri modificate față de mai", "3.000 rânduri; circa 17% modificate față de iulie (mai ales Anexele I și II)"],
  },
  {
    criteriu: "Anexa II — Sănătate (exemple)",
    valori: [
      "medic primar 4,00 · specialist 3,20 · medic 1,76 · asistent S principal 1,90 · farmacist primar 2,40",
      "4,00 · 3,20 · 2,16 · 1,92 · 2,70",
      "4,00 · 3,20 · 2,16 · 1,92 · 2,90; rezidenți pe ani (an V 2,45, an IV 2,35)",
    ],
  },
  {
    criteriu: "Sănătate: sporuri (Anexa II cap. II)",
    valori: [
      "ture 10%; weekend +10%; gardă la domiciliu 15%; condiții deosebit de periculoase până la 40% (nivelul I) sau 50% (nivelul II)",
      "ture 15%; weekend +30%; gardă la domiciliu 40%; condiții deosebit de periculoase până la 50% (nivelul I) sau 30% (nivelul II), după Digi24 și Medic24",
      "ture 15%; weekend +40%; gardă la domiciliu 40%; condiții deosebit de periculoase 40–55%, 30–50% sau 15–30%, pe trei niveluri",
    ],
  },
  {
    criteriu: "Anexa VI — solda de grad",
    valori: ["Mareșal 1,00 → Soldat 0,10", "Mareșal 1,10 · General 1,05 · Colonel 0,75 · Căpitan 0,67 · Sublocotenent 0,63 · Sergent 0,50 · Soldat 0,40", "identic cu iulie"],
  },
  {
    criteriu: "Diferența salarială tranzitorie",
    valori: ["față de dec. 2026, plătită cel târziu până la 31 dec. 2031 (art. 32)", "față de nov. 2026 (art. 33)", "față de nov. 2026, fără limita 2031 (art. 33)"],
  },
  {
    criteriu: "Anexa IX — demnitari",
    valori: ["un singur coeficient", "coloane 2026/2027, 2028, 2029, 2030, 2031 (eșalonare)", "eșalonare 2026/2027 → 2031; aleși locali pe 28 de trepte de populație"],
  },
  {
    criteriu: "Anexa VIII — administrație locală",
    valori: ["4 trepte de populație", "4 trepte", "5 trepte (noi: 120.001–200.000 și 50.001–120.000); grade noi „superior 4/3/2”"],
  },
  {
    criteriu: "Titlu de doctor",
    valori: ["—", "—", "500 lei brut/lună, sumă fixă, în afara plafonului (art. 39)"],
  },
  {
    criteriu: "Sănătate: categorii de unități",
    valori: ["—", "±15% pe categorii", "6 categorii de unități + factori de multiplicare pe grupe (min. 8/6/4/2%), stabiliți anual prin HG (Anexa II cap. II)"],
  },
];

const NEMODELAT = [
  {
    titlu: "Sănătate — categoriile de unități și factorii pe grupe",
    text: "Varianta din 20 august (Anexa II cap. II) împarte unitățile sanitare în 6 categorii și prevede factori de multiplicare pe grupe de personal (minimum 8/6/4/2%), stabiliți anual prin Hotărâre de Guvern. Tabelul de coeficienți scrie că e pentru „Categoria II”, dar textul anexei spune că e pentru categoria III. Fără hotărârea de Guvern nu avem din ce calcula, așa că nu aplicăm niciun factor.",
  },
  {
    titlu: "Indemnizația pentru titlul științific de doctor",
    text: "500 lei brut/lună, sumă fixă, în afara plafonului sporurilor (art. 39 în varianta din 20 august, ca modificare a Legii 153/2017). Nu este inclusă în calcul. Dacă o primești, adun-o tu la salariul brut.",
  },
  {
    titlu: "Premiul de performanță",
    text: "10–20% din salariul de bază, acordat discreționar unui procent limitat din personal (art. 22). Nu este un drept lunar, deci nu intră în estimare.",
  },
];

export default function Variante() {
  return (
    <section className="bg-slate-50 border-t border-slate-200">
      <details className="group/sec">
        <summary className="mx-auto flex min-h-[64px] max-w-6xl cursor-pointer list-none items-center gap-4 px-4 py-4 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Ce s-a schimbat între variante</h2>
            <span className="mt-0.5 block text-sm text-slate-600">25 mai, 17 iulie și 20 august 2026, față în față</span>
          </span>
          <ChevronRight className="h-6 w-6 shrink-0 text-rt-navy group-open/sec:rotate-90" aria-hidden="true" />
        </summary>
      <div id="variante" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-12">
        <div className="mb-6 max-w-3xl">
          <p className="mt-2 text-slate-600">
            Calculatorul are trei texte publicate în 2026: <strong>25 mai</strong> (MMFTSS),{" "}
            <strong>17 iulie</strong> (MMFTSS) și <strong>20 august</strong> (publicat de
            federațiile sindicale). Niciunul nu a fost adoptat. Formulele de calcul (gradații,
            plafon, fiscalitate) sunt identice; diferă valoarea de referință, data aplicării,
            coeficienții și câteva reguli speciale. Alegi varianta din bara de sus — implicit
            calculăm pe cea din{" "}
            {VARIANTE.find((v) => v.id === VARIANTA_IMPLICITA)?.eticheta}.
          </p>
          <p className="mt-2 text-slate-600">
            Pe 27 august 2026 Ministerul Muncii a publicat încă o formă, pe care a numit-o finală (
            <a
              href={STADIU_SURSE.forma27August.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-700 underline underline-offset-2"
            >
              {STADIU_SURSE.forma27August.titlu}
            </a>
            ). Valoarea de referință a rămas 4.000 de lei. Forma aceea nu e în calculator.
          </p>
        </div>

        <div
          className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"
          tabIndex={0}
          role="region"
          aria-label="Tabel comparativ: cele trei variante ale proiectului (se derulează lateral)"
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-600">
                <th className="px-4 py-3 font-semibold w-44">Criteriu</th>
                {VARIANTE.map((v) => (
                  <th key={v.id} className="px-4 py-3 font-semibold">
                    <span className="block text-slate-900 normal-case text-sm">
                      Varianta {v.numar} — {v.eticheta}
                    </span>
                    <span className="block font-normal normal-case text-[11px] text-slate-500 mt-0.5">
                      Valoare de referință {v.valoareReferinta.toLocaleString("ro-RO")} lei · {v.intrareInVigoareText}
                      {v.id === VARIANTA_IMPLICITA ? " · implicit" : ""}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RANDURI.map((r) => (
                <tr key={r.criteriu} className="align-top">
                  <th
                    scope="row"
                    className="px-4 py-3 text-left font-semibold text-slate-800 text-xs md:text-sm"
                  >
                    {r.criteriu}
                  </th>
                  {r.valori.map((val, i) => (
                    <td key={i} className="px-4 py-3 text-slate-700 text-xs md:text-sm leading-snug">
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 grid md:grid-cols-3 gap-3">
          {VARIANTE.map((v) => (
            <details key={v.id} className="rounded-2xl border border-slate-200 bg-white p-4 group">
              <summary className="cursor-pointer text-sm font-semibold text-slate-900 list-none flex min-h-[44px] items-center justify-between gap-2">
                <span>Note — varianta {v.numar} ({v.eticheta})</span>
                <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 transition group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true" />
              </summary>
              <ul className="mt-3 space-y-2 text-xs text-slate-600 leading-snug list-disc pl-4">
                {v.note.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-center gap-2 text-amber-900 font-semibold">
            <Ban className="w-4 h-4" strokeWidth={2} />
            Ce NU este modelat în calculator
          </div>
          <ul className="mt-3 grid md:grid-cols-3 gap-4 text-sm text-amber-900/90">
            {NEMODELAT.map((n) => (
              <li key={n.titlu}>
                <p className="font-semibold text-amber-950">{n.titlu}</p>
                <p className="mt-1 text-xs leading-relaxed">{n.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      </details>
    </section>
  );
}
