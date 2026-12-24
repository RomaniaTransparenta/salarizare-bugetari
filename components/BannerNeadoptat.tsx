import { AlertTriangle } from "lucide-react";
import { LEGEA_DE_AZI, STADIU_SURSE } from "@/lib/stadiu";

/**
 * Banner permanent: legea nu e adoptată. Stadiul și sursele stau în lib/stadiu.ts;
 * textul se schimbă doar cu o sursă publică.
 */
export default function BannerNeadoptat() {
  return (
    <div role="note" aria-label="Stadiul legii" className="bg-rose-50 border-b border-rose-200 text-rose-900">
      <div className="mx-auto max-w-6xl px-4 py-2 flex items-start gap-3 text-sm leading-relaxed">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" strokeWidth={2} aria-hidden="true" />
        <details>
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <strong className="font-semibold">Legea nu e adoptată.</strong> Azi salariile se plătesc pe {LEGEA_DE_AZI}.{" "}
            <span className="font-medium underline underline-offset-2">Când s-ar aplica</span>
          </summary>
          <p className="mt-1">
            Pe 23 decembrie 2026, ministrul Muncii a spus că ar urma să fie terminată în 2027 și aplicată din 2028 (
            <a
              href={STADIU_SURSE.minister2028.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-rose-700"
            >
              Adevărul
            </a>
            ).
          </p>
        </details>
      </div>
    </div>
  );
}
