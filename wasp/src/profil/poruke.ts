// Poruke profila u sučelju (na engleskom); pravila su u pravila.ts
import {
  NAJMANJI_RADIJUS_KM,
  NAJVECA_DULJINA_IMENA,
  NAJVECA_DULJINA_OPISA,
  NAJVECI_RADIJUS_KM,
  provjeriProfil,
  type GreskeProfila,
  type UnosProfila,
} from "./pravila";

// Poruke za polja koja ne prolaze provjeriProfil; prazan objekt znači da je unos ispravan
export function porukePolja(unos: UnosProfila): GreskeProfila {
  const poruke: Required<GreskeProfila> = {
    nazKorisnik:
      unos.nazKorisnik.trim() === ""
        ? "Name or nickname can't be empty."
        : `Name or nickname can have at most ${NAJVECA_DULJINA_IMENA} characters.`,
    opis: `This can have at most ${NAJVECA_DULJINA_OPISA} characters.`,
    sifMjesto: "Choose a city from the list.",
    maxUdaljenostKm: `Choose a distance from ${NAJMANJI_RADIJUS_KM} to ${NAJVECI_RADIJUS_KM} km.`,
    postavkeObavijesti: "Choose how we should reach you.",
  };
  const neispravna = Object.keys(provjeriProfil(unos)) as (keyof UnosProfila)[];
  return Object.fromEntries(neispravna.map((polje) => [polje, poruke[polje]]));
}

// Poruka kad poslužitelj odbije zahtjev
export function porukaGreske(e: unknown): string {
  switch ((e as { statusCode?: number } | null)?.statusCode) {
    case 400:
      return "Some of the details aren't valid. Check them and try again.";
    case 401:
      return "Sign in to do this.";
    case 403:
      return "Your account can't do this.";
    default:
      return "Something went wrong. Please try again.";
  }
}
