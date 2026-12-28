// PRAVILA OCJENA I RECENZIJA (F-012, F-013). Bez uvoza iz wasp/server, da ih testovi mogu učitati.

export const NAJVECA_DULJINA_RECENZIJE = 3000;

// Granice jednog upita, da jedan zahtjev ne može povući previše podataka
export const NAJVISE_STAVKI = 500;
export const NAJVISE_RECENZIJA = 200;

// Ocjena je cijeli broj od 1 do 5 (isto pravilo čuva i CHECK chk_ocjena_1_5 u bazi)
export function jeOcjena(vrijednost: unknown): vrijednost is number {
  return (
    typeof vrijednost === "number" &&
    Number.isInteger(vrijednost) &&
    vrijednost >= 1 &&
    vrijednost <= 5
  );
}

// Vraća poruku greške ili null ako je tekst (već bez rubnih razmaka) ispravan
export function provjeriRecenziju(tekst: string): string | null {
  if (tekst.length === 0) return "Recenzija ne može biti prazna.";
  if (tekst.length > NAJVECA_DULJINA_RECENZIJE) {
    return `Recenzija može imati najviše ${NAJVECA_DULJINA_RECENZIJE} znakova.`;
  }
  return null;
}

export type SazetakOcjena = {
  prosjek: number | null; // null dok nema nijedne ocjene
  broj: number;
  raspodjela: number[]; // broj ocjena 1, 2, 3, 4, 5 (tim redom)
};

// Iz broja glasova po ocjeni računa prosjek, ukupan broj i raspodjelu
export function sazmiOcjene(
  grupe: { ocjena: number; broj: number }[],
): SazetakOcjena {
  const raspodjela = [0, 0, 0, 0, 0];
  let broj = 0;
  let zbroj = 0;
  for (const g of grupe) {
    raspodjela[g.ocjena - 1] += g.broj;
    broj += g.broj;
    zbroj += g.ocjena * g.broj;
  }
  return { prosjek: broj > 0 ? zbroj / broj : null, broj, raspodjela };
}
