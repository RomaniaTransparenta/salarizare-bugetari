import { ChevronRight, CircleHelp, FileCheck, ExternalLink, Heart, Coffee } from "lucide-react";

// Moștenire: îndemnul la donații („Buy me a coffee") și textul la persoana întâi.
// Calculatorul apare acum ca parte din România Transparentă; se reactivează la build cu
// NEXT_PUBLIC_LEGACY_PERSONAL=1.
const LEGACY_PERSONAL = process.env.NEXT_PUBLIC_LEGACY_PERSONAL === "1";
import ModeSwitcher from "@/components/ModeSwitcher";
import Sources from "@/components/Sources";
import BannerNeadoptat from "@/components/BannerNeadoptat";
import Variante from "@/components/Variante";
import { VARIANTE, VARIANTA_IMPLICITA } from "@/lib/variants";
import { LEGEA_DE_AZI, STADIU_SURSE } from "@/lib/stadiu";
import { numarFunctii } from "@/lib/variants-data";
import type { Metadata } from "next";
import Link from "next/link";
import { GRILE, RT_ORGANIZATIE, RT_SITE, SITE_URL, VARIANTE_TEXT, grilaDupaSlug, jsonLd } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  const implicita = VARIANTE.find((v) => v.id === VARIANTA_IMPLICITA)!;
  const functii = VARIANTE.map((v) => ({ id: v.id, eticheta: v.eticheta, n: numarFunctii(v.id) }));

  return (
    <main className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@graph": [
            {
              "@type": "WebApplication",
              "@id": `${SITE_URL}/#aplicatie`,
              name: "Calculator de salarii pentru bugetari",
              url: `${SITE_URL}/`,
              applicationCategory: "FinanceApplication",
              operatingSystem: "Any",
              inLanguage: "ro",
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: "0", priceCurrency: "RON" },
              description: `Calculează cât ar fi salariul brut și net al personalului plătit din fonduri publice după proiectul noii legi a salarizării, în variantele: ${VARIANTE_TEXT}. Proiectul nu e adoptat. Nu calculează salariul de azi, care se plătește pe ${LEGEA_DE_AZI}.`,
              publisher: RT_ORGANIZATIE,
            },
            { "@type": "WebPage", "@id": `${SITE_URL}/#webpage`, name: "Calculator de salarii pentru bugetari", url: `${SITE_URL}/`, inLanguage: "ro", isPartOf: RT_SITE, publisher: RT_ORGANIZATIE, mainEntity: { "@id": `${SITE_URL}/#aplicatie` } },
          ],
        })}
      />
      <BannerNeadoptat />

      <section className="rt-hero relative overflow-hidden bg-rt-navy text-white">
        <div className="relative mx-auto max-w-6xl px-4 py-4 md:py-8">
          {/* firimiturile site-ului (antetul pus prin SSI nu le are), ca pe celelalte registre */}
          <nav aria-label="Firul paginii" className="mb-2 text-sm md:mb-4">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li className="flex items-center">
                <a
                  href="https://romaniatransparenta.eu/registre/"
                  className="inline-flex min-h-[24px] items-center font-medium text-white underline underline-offset-[3px] decoration-1 hover:text-rt-yellow hover:decoration-2"
                >
                  Registre
                </a>
              </li>
              <li className="flex items-center gap-1.5 text-white/90">
                <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
                <span aria-current="page">Salarii</span>
              </li>
            </ol>
          </nav>
          <h1 className="text-2xl md:text-[2.5rem] font-black tracking-[-0.015em] leading-[1.1]">
            Calculator de salarii pentru bugetari
          </h1>
          <p className="mt-2 max-w-2xl text-sm md:text-base text-white/90 leading-relaxed">
            Afli cât ai câștiga după proiectul noii legi a salarizării, dacă ar fi adoptat așa cum e
            scris. Pornim de la varianta din {implicita.eticheta}. Poți alege și alta.
          </p>
          <details className="group mt-3 max-w-2xl rounded-2xl bg-white text-sm leading-relaxed text-slate-800">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-3 px-4 py-2 [&::-webkit-details-marker]:hidden">
              <CircleHelp className="h-5 w-5 shrink-0 text-rt-navy" strokeWidth={2} aria-hidden="true" />
              <strong className="flex-1 text-slate-900">E corect salariul tău de azi?</strong>
              <ChevronRight className="h-5 w-5 shrink-0 text-rt-navy group-open:rotate-90" aria-hidden="true" />
            </summary>
            <div className="border-t border-slate-200 px-4 py-3">
              <p>
                Calculatorul nu poate răspunde. Azi salariile se plătesc pe {LEGEA_DE_AZI}, iar grila ei nu e aici.
              </p>
              <p className="mt-1.5">
                Caută-ți funcția în lista de salarii a instituției tale. Trebuie s-o publice pe site, la 31 martie și
                la 30 septembrie (
                <a
                  href={STADIU_SURSE.listaObligatorie.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-700 underline underline-offset-2"
                >
                  Inspecția Muncii
                </a>
                ). Lucrezi într-un spital public?{" "}
                <a href={STADIU_SURSE.salariiSpitale.url} className="font-semibold text-brand-700 underline underline-offset-2">
                  Vezi salariile din listele spitalelor
                </a>
                .
              </p>
            </div>
          </details>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 text-sm text-white/85">
            <span className="inline-flex items-center gap-1.5">
              <FileCheck className="w-4 h-4" />
              {functii.map((f) => `${f.n.toLocaleString("ro-RO")} (${f.eticheta})`).join(", ")}: rânduri din grilă, pentru
              fiecare variantă a legii
            </span>
            <a
              href="#variante"
              className="inline-flex min-h-[44px] items-center gap-1.5 underline-offset-2 hover:underline"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              Ce s-a schimbat între variante
            </a>
            <a
              href="#sources"
              className="inline-flex min-h-[44px] items-center gap-1.5 underline-offset-2 hover:underline"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              Documentele folosite
            </a>
          </div>
        </div>
      </section>

      <ModeSwitcher />

      <Variante />

      <Sources />

      <section id="grile" className="border-t bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">Grilele de salarizare, pe domenii</h2>
          <p className="mt-1 text-sm text-slate-600">
            Coeficienții și salariul de bază din varianta din {implicita.eticheta}, anexă cu anexă.{" "}
            <Link href="/grila" className="text-brand-700 underline underline-offset-2">Toate grilele</Link>
            {" · "}
            <Link href="/ghiduri" className="text-brand-700 underline underline-offset-2">Ghiduri: cum se calculează, pe funcții</Link>
            {" · "}
            <Link href="/widget" className="text-brand-700 underline underline-offset-2">Pune calculatorul pe site-ul tău</Link>
          </p>
          <p className="mt-2 text-sm text-slate-600">
            Lucrezi în sănătate? Vezi ghidul{" "}
            <Link href="/ghiduri/salariu-medic-primar" className="text-brand-700 underline underline-offset-2">
              salariu medic primar
            </Link>
            : cât ar fi în proiectul noii legi, cu net.
          </p>
          <ul className="mt-4 grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            {GRILE.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/grila/${g.slug}`}
                  className="flex min-h-[44px] items-center py-1 text-brand-700 underline-offset-2 hover:underline md:min-h-[32px]"
                >
                  Anexa {g.anexa}: {grilaDupaSlug(g.slug)!.nume}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white border-t border-rt-line">
        <div className="mx-auto max-w-3xl px-4 py-10 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-brand-100 text-rt-navy mb-3">
            <Heart className="w-6 h-6" strokeWidth={2} />
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">
            Gratuit, fără reclame, fără tracking
          </h2>
          {LEGACY_PERSONAL ? (
            <>
            <p className="mt-3 text-sm md:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Am construit acest calculator pentru cei circa 1,3 milioane de bugetari din
              România care vor să înțeleagă cum îi afectează noua lege a salarizării —
              fără să trebuiască să citească zeci de articole și 9 anexe Excel, de trei ori.
              Proiect independent, open-source, neafiliat cu vreo instituție publică.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Dacă ți-a fost util și vrei să mă susții ca să-l țin online și actualizat:
            </p>
            <a
              href="https://buymeacoffee.com/alexmantello"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rt-btn rt-btn--primary rt-btn--sm"
            >
              <Coffee className="w-4 h-4" strokeWidth={2.25} />
              Buy me a coffee
            </a>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm md:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
                Calculatorul e făcut pentru cei circa 1,3 milioane de bugetari din România care vor să
                înțeleagă ce le-ar aduce proiectul noii legi a salarizării, fără să citească zeci de articole
                și 9 anexe. Proiect independent, open-source, neafiliat cu vreo
                instituție publică.
              </p>
              <a
                href="https://romaniatransparenta.eu/despre/"
                className="rt-btn rt-btn--primary rt-btn--sm mt-5 max-w-full !whitespace-normal text-center !leading-tight !py-2.5"
              >
                Face parte din România Transparentă
                <ExternalLink className="w-4 h-4" />
              </a>
            </>
          )}
        </div>
      </section>

      <section className="sl-disclaimer" aria-label="Disclaimer">
        <div className="mx-auto max-w-6xl px-6 py-10 md:px-10 md:py-14 text-sm space-y-3">
          <p className="text-white font-bold">Disclaimer</p>
          <p className="text-white/85 leading-relaxed">
            Acesta este un <strong className="text-white">instrument neoficial,
            informativ</strong>, dezvoltat independent și oferit{" "}
            <strong className="text-white">gratuit</strong> personalului din sectorul
            bugetar. Nu suntem afiliați cu Ministerul Muncii, cu Guvernul României sau
            cu vreo altă instituție publică. Calculele se bazează pe cele trei variante
            publicate ale proiectului de lege (25 mai, 17 iulie și 20 august 2026) și pe
            coeficienții publicați împreună cu fiecare — proiectul{" "}
            <strong className="text-white">nu este adoptat</strong>, iar conținutul lui se
            poate modifica până la promulgare. Valoarea de referință fixată prin proiect este{" "}
            {VARIANTE.map((v, i) => (
              <span key={v.id}>
                {i > 0 && (i === VARIANTE.length - 1 ? " și " : ", ")}
                <strong className="text-white">
                  {v.valoareReferinta.toLocaleString("ro-RO")} lei
                </strong>{" "}
                ({v.eticheta}, {v.articolValoareReferinta})
              </span>
            ))}
            ; pentru anii următori va fi stabilită prin Hotărâre de Guvern.
          </p>
          <p className="text-white/85 leading-relaxed">
            Nu garantăm corectitudinea calculelor și nu ne asumăm răspunderea pentru
            deciziile luate pe baza lor — pentru sume oficiale consultă fluturașul de
            salariu emis de angajator. Nu colectăm date personale, nu folosim cookies
            de tracking, nu rulăm reclame.
          </p>
          <p className="text-white/85">
            Sursa coeficienților:{" "}
            <a
              className="text-white underline underline-offset-2 hover:text-rt-yellow"
              href="https://mmuncii.gov.ro/legea-salarizarii/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ministerul Muncii — Legea salarizării
            </a>{" "}
            (25 mai, 17 iulie) și{" "}
            <a
              className="text-white underline underline-offset-2 hover:text-rt-yellow"
              href="https://publisind.ro/legea-salarizarii-varianta-iii-20-august-2026/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Publisind
            </a>{" "}
            /{" "}
            <a
              className="text-white underline underline-offset-2 hover:text-rt-yellow"
              href="https://solidaritatea-sanitara.ro/proiectul-legii-salarizarii-varianta-20-08-2026/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Solidaritatea Sanitară
            </a>{" "}
            (20 august).
          </p>
          <p className="text-white/85 text-xs pt-2 border-t border-white/20 flex items-center justify-center flex-wrap gap-1">
            Construit cu
            <Heart className="w-3 h-3 inline text-rt-red fill-rt-red" />
            pentru bugetarii din România · Open-source ·{" "}
            <a
              href="https://github.com/RomaniaTransparenta/salarizare-bugetari"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline underline-offset-2 hover:text-rt-yellow"
            >
              GitHub
            </a>
          </p>
        </div>
      </section>

    </main>
  );
}
