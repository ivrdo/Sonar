// PRAVILA PROFILA (F-003) I ONBOARDINGA (F-004). Bez uvoza iz wasp/server, da ih mogu koristiti i sučelje i testovi.

export const NAJVECA_DULJINA_IMENA = 100;
export const NAJVECA_DULJINA_OPISA = 300;
export const NAJMANJI_RADIJUS_KM = 10;
export const NAJVECI_RADIJUS_KM = 300;

// Kanali kojima korisnik želi primati obavijesti (Korisnik.postavkeObavijesti)
export type PostavkeObavijesti = { uAplikaciji: boolean; email: boolean };

// Vrijede dok korisnik ništa ne odabere (u bazi je tada prazan objekt)
const ZADANE_POSTAVKE: PostavkeObavijesti = { uAplikaciji: true, email: false };

// Stupac je JSON, pa oblik provjeravamo pri čitanju; što nedostaje, dobiva zadanu vrijednost
export function procitajPostavke(json: unknown): PostavkeObavijesti {
  const p = (json ?? {}) as Record<string, unknown>;
  return {
    uAplikaciji:
      typeof p.uAplikaciji === "boolean"
        ? p.uAplikaciji
        : ZADANE_POSTAVKE.uAplikaciji,
    email: typeof p.email === "boolean" ? p.email : ZADANE_POSTAVKE.email,
  };
}

// Postavke koje se unose i u onboardingu i na profilu
export type UnosPostavki = {
  sifMjesto: number | null; // null dok korisnik ne odabere grad
  maxUdaljenostKm: number;
  postavkeObavijesti: PostavkeObavijesti;
};

export type UnosProfila = UnosPostavki & {
  nazKorisnik: string;
  opis: string; // prazan tekst znači da opisa nema
};

export type GreskeProfila = Partial<Record<keyof UnosProfila, string>>;

// Vraća poruku za svako neispravno polje; prazan objekt znači da je unos ispravan.
// Podaci stižu od klijenta, pa provjeravamo i tipove. Postoji li grad, provjerava akcija.
export function provjeriProfil(
  unos: Partial<Record<keyof UnosProfila, unknown>>,
): GreskeProfila {
  const greske: GreskeProfila = {};
  const { nazKorisnik, opis } = unos;

  if (typeof nazKorisnik !== "string" || nazKorisnik.trim() === "") {
    greske.nazKorisnik = "Ime ili nadimak ne može biti prazno.";
  } else if (nazKorisnik.trim().length > NAJVECA_DULJINA_IMENA) {
    greske.nazKorisnik = `Ime ili nadimak može imati najviše ${NAJVECA_DULJINA_IMENA} znakova.`;
  }

  if (typeof opis !== "string") {
    greske.opis = "Neispravan opis.";
  } else if (opis.trim().length > NAJVECA_DULJINA_OPISA) {
    greske.opis = `Opis može imati najviše ${NAJVECA_DULJINA_OPISA} znakova.`;
  }

  return { ...greske, ...provjeriPostavke(unos) };
}

export function provjeriPostavke(
  unos: Partial<Record<keyof UnosPostavki, unknown>>,
): GreskeProfila {
  const greske: GreskeProfila = {};
  const { sifMjesto, maxUdaljenostKm } = unos;

  if (sifMjesto !== null && !jeCijeliBroj(sifMjesto, 1, 2 ** 31 - 1)) {
    greske.sifMjesto = "Neispravno mjesto stanovanja.";
  }

  if (!jeCijeliBroj(maxUdaljenostKm, NAJMANJI_RADIJUS_KM, NAJVECI_RADIJUS_KM)) {
    greske.maxUdaljenostKm = `Udaljenost mora biti cijeli broj od ${NAJMANJI_RADIJUS_KM} do ${NAJVECI_RADIJUS_KM} km.`;
  }

  const postavke = unos.postavkeObavijesti as
    Record<string, unknown> | null | undefined;
  if (
    typeof postavke?.uAplikaciji !== "boolean" ||
    typeof postavke.email !== "boolean"
  ) {
    greske.postavkeObavijesti = "Neispravne postavke obavijesti.";
  }

  return greske;
}

function jeCijeliBroj(v: unknown, najmanje: number, najvise: number): boolean {
  return Number.isInteger(v) && Number(v) >= najmanje && Number(v) <= najvise;
}

// ─── Onboarding ─────────────────────────────────────────────────────────────

// Granica odabira, da jedan zahtjev ne može upisati previše veza
export const NAJVISE_ODABIRA = 50;

// Sve je neobavezno: tko preskoči korak, šalje prazan popis odnosno zadane postavke
export type UnosOnboardinga = UnosPostavki & {
  sifOznake: number[]; // odabrani žanrovi
  mbidovi: string[]; // odabrani izvođači
};

// Vraća poruku greške ili null ako je unos ispravan
export function provjeriOnboarding(
  unos: Partial<Record<keyof UnosOnboardinga, unknown>>,
): string | null {
  if (!jeSifreOznaka(unos.sifOznake)) return "Neispravan popis žanrova.";
  if (!jePopis(unos.mbidovi, (v) => typeof v === "string" && v !== "")) {
    return "Neispravan popis izvođača.";
  }
  return Object.values(provjeriPostavke(unos))[0] ?? null;
}

export function jeSifreOznaka(v: unknown): v is number[] {
  return jePopis(v, (sif) => jeCijeliBroj(sif, 1, 2 ** 31 - 1));
}

// Popis ispravnih i međusobno različitih vrijednosti, ne dulji od NAJVISE_ODABIRA
function jePopis(v: unknown, ispravan: (el: unknown) => boolean): boolean {
  return (
    Array.isArray(v) &&
    v.length <= NAJVISE_ODABIRA &&
    v.every(ispravan) &&
    new Set(v).size === v.length
  );
}
