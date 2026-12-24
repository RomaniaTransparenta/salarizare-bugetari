// Notele de subsol ale grilelor oficiale, pentru ecran și pentru căutare.
// data/note-subsol.json se face cu scripts/note-subsol.mjs din xlsx-urile din public/sources.
import note from "@/data/note-subsol.json";
import { cheieFoaie, noteDin } from "./denumiri";

const NOTE = note as Record<string, Record<string, Record<string, string>>>;

type Rand = { functie: string; grad?: string; sheet: string };

/** Textele notelor de subsol care țin de un rând din grilă. */
export function noteFunctie(e: Rand, variantaId: string): string[] {
  const foaie = NOTE[variantaId]?.[cheieFoaie(e.sheet)];
  if (!foaie) return [];
  return noteDin(`${e.functie} ${e.grad ?? ""}`).flatMap((k) => (foaie[k] ? [foaie[k]] : []));
}

/** Notele „Se aplică și funcțiilor de …": denumiri care nu apar altfel în grilă. */
export function denumiriDinNote(e: Rand, variantaId: string): string {
  return noteFunctie(e, variantaId).filter((t) => /^Se aplic/i.test(t)).join(" ");
}
