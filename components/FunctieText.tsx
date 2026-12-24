"use client";

import { Info } from "lucide-react";
import { numeCurat, prescurtariDin, studiiInCuvinte } from "@/lib/denumiri";
import { noteFunctie } from "@/lib/note";

type Rand = {
  functie: string;
  studii: string;
  grad: string;
  vechime: string;
  sheet: string;
  subcapitol?: string;
};

/** Detaliile unui rând din grilă, în cuvinte: „Studii superioare · principal · peste 25 ani". */
export function detaliiFunctie(e: Rand): string {
  return [
    e.studii && `Studii ${studiiInCuvinte(e.studii)}`,
    numeCurat(e.grad ?? ""),
    numeCurat(e.vechime ?? ""),
    e.subcapitol,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Prescurtările și notele de subsol ale unei funcții, scrise pe înțeles.
 * `scurt` = varianta din listă: doar „se aplică și funcțiilor de …", pe cel mult două rânduri.
 */
export function ExplicatiiFunctie({ e, variantaId, scurt }: { e: Rand; variantaId: string; scurt?: boolean }) {
  const prescurtari = prescurtariDin(`${e.functie} ${e.grad ?? ""}`);
  const note = noteFunctie(e, variantaId).filter((t) => !scurt || /^Se aplic/i.test(t));
  if (!prescurtari.length && !note.length) return null;
  const abrevieri = prescurtari.map(([p, inteles]) => (
    <span key={p} className="block">
      {p} înseamnă {inteles}.
    </span>
  ));
  if (scurt)
    return (
      <span className="mt-0.5 block text-xs leading-snug text-slate-500">
        {abrevieri}
        {note.map((t) => (
          <span key={t} className="line-clamp-2">
            {t}
          </span>
        ))}
      </span>
    );
  return (
    <div className="mt-1 text-xs leading-snug text-slate-500">
      {abrevieri}
      {note.length > 0 && (
        <details>
          <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-sm font-medium text-brand-700 underline underline-offset-2 sm:min-h-[32px]">
            {note.length === 1 ? "Nota din grilă pentru funcția ta" : `Cele ${note.length} note din grilă pentru funcția ta`}
          </summary>
          {note.map((t) => (
            <p key={t} className="mb-2 max-w-prose text-sm leading-relaxed text-slate-600">
              {t}
            </p>
          ))}
        </details>
      )}
    </div>
  );
}

/** Ce am schimbat în textul căutat: greșeli corectate și cuvinte care nu apar în nicio denumire. */
export function MesajCautare({ corectat, ignorate, gasite }: { corectat: string | null; ignorate: string[]; gasite: number }) {
  if (!corectat && !ignorate.length) return null;
  return (
    <p role="status" className="mt-2 text-sm text-slate-600">
      {corectat && gasite > 0 && (
        <>
          Am căutat <strong>{corectat}</strong>.{" "}
        </>
      )}
      {ignorate.length > 0 && gasite > 0 && (
        <>
          Nu am găsit în denumiri: <strong>{ignorate.join(", ")}</strong>. Îți arătăm ce se potrivește cu restul.
        </>
      )}
    </p>
  );
}

/** Ce nu am putut verifica la un spor. */
export function SporNesigur({ text }: { text: string }) {
  return (
    <span className="mt-1.5 flex items-start gap-1.5 text-xs leading-snug text-amber-800">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>
        <strong>Nesigur:</strong> {text}
      </span>
    </span>
  );
}
