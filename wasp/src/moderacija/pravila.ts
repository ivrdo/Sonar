// PRAVILA MODERACIJE (F-029, F-030, F-032). Bez uvoza iz wasp/server, da ih testovi mogu učitati.
import type { PrijavaSadrzajaStanje } from "@prisma/client";

// Razlozi koje korisnik bira pri prijavi (UC-010, korak 2). Prikazuju se u sučelju, pa su na engleskom.
export const RAZLOZI_PRIJAVE: string[] = [
  "Offensive or hateful",
  "Spam or advertising",
  "False or misleading",
  "Other",
];

// Najveća duljina slobodnog teksta: opisa uz prijavu i razloga odluke moderatora
export const NAJVECA_DULJINA_TEKSTA = 500;

export type RadnjaModeratora = "PREUZMI" | "UKLONI" | "ODBACI";

export type NovaPrijava = {
  sifPodnositelj: number; // sifKorisnik korisnika koji prijavljuje
  sifAutoraSadrzaja: number; // sifKorisnik autora recenzije, odnosno vlasnika profila
  razlog: string; // jedan od RAZLOZI_PRIJAVE
  opis?: string; // neobavezan dodatni opis
};

export function provjeriPrijavu(prijava: NovaPrijava): string | null {
  if (!RAZLOZI_PRIJAVE.includes(prijava.razlog))
    return "Odaberite razlog prijave.";
  if (prijava.sifPodnositelj === prijava.sifAutoraSadrzaja) {
    return "Ne možete prijaviti vlastiti sadržaj.";
  }
  if ((prijava.opis ?? "").trim().length > NAJVECA_DULJINA_TEKSTA) {
    return `Opis može imati najviše ${NAJVECA_DULJINA_TEKSTA} znakova.`;
  }
  return null;
}

export function tekstRazloga(razlog: string, opis?: string): string {
  const dodatak = opis?.trim();
  return dodatak ? `${razlog}: ${dodatak}` : razlog;
}

export function sljedeceStanje(
  trenutno: PrijavaSadrzajaStanje,
  radnja: RadnjaModeratora,
): PrijavaSadrzajaStanje | null {
  if (radnja === "PREUZMI" && trenutno === "PRIJAVLJENO") return "U_OBRADI";
  if (radnja === "UKLONI" && trenutno === "U_OBRADI") return "UKLONJENO";
  if (radnja === "ODBACI" && trenutno === "U_OBRADI") return "ODBACENO";
  return null;
}

export function provjeriRazlogOdluke(razlogOdluke: string): string | null {
  const tekst = razlogOdluke.trim();
  if (tekst.length === 0) return "Upišite razlog odluke.";
  if (tekst.length > NAJVECA_DULJINA_TEKSTA) {
    return `Razlog može imati najviše ${NAJVECA_DULJINA_TEKSTA} znakova.`;
  }
  return null;
}

export function opisZapisa(zapis: {
  sifPrijava: number;
  vrstaSadrzaja: "recenzija" | "profil";
  sifSadrzaja: number;
  sifAutoraSadrzaja: number;
  razlogOdluke: string;
}): string {
  return `Prijava ${zapis.sifPrijava}: ${zapis.vrstaSadrzaja} ${zapis.sifSadrzaja}, autor ${zapis.sifAutoraSadrzaja}. Razlog: ${zapis.razlogOdluke.trim()}`;
}

// AUTOMATSKA SUSPENZIJA (F-031). Broj i trajanje sustav čita iz PraviloSustava; ovo su zadane vrijednosti ako redak ne postoji.
export const ZADANI_BROJ_UKLONJENIH_DO_SUSPENZIJE = 3;
export const ZADANO_TRAJANJE_SUSPENZIJE_DANA = 7;

export type PraviloSuspenzije = {
  brojUklonjenihDoSuspenzije: number;
  trajanjeSuspenzijeDana: number;
};

export function procitajPraviloSuspenzije(
  redak: PraviloSuspenzije | null,
): PraviloSuspenzije {
  return {
    brojUklonjenihDoSuspenzije:
      redak?.brojUklonjenihDoSuspenzije ?? ZADANI_BROJ_UKLONJENIH_DO_SUSPENZIJE,
    trajanjeSuspenzijeDana:
      redak?.trajanjeSuspenzijeDana ?? ZADANO_TRAJANJE_SUSPENZIJE_DANA,
  };
}

// Jedno uklonjeni sadržaj zatvara više prijava istom odlukom, pa brojimo različite sadržaje (recenziju po šifri, profil po vlasniku), a ne retke prijava.
export function brojUklonjenihSadrzaja(
  prijave: { sifRecenzija: number | null; sifPrijavljeni: number | null }[],
): number {
  return new Set(
    prijave.map((p) => p.sifRecenzija ?? `p${p.sifPrijavljeni}`),
  ).size;
}

export function jeSuspenzijaObvezna(
  brojUklonjenihSadrzaja: number,
  pravilo: PraviloSuspenzije,
): boolean {
  return brojUklonjenihSadrzaja >= pravilo.brojUklonjenihDoSuspenzije;
}

export function opisZapisaSuspenzije(
  brojUklonjenihSadrzaja: number,
  pravilo: PraviloSuspenzije,
): string {
  return `Račun je automatski suspendiran nakon ${brojUklonjenihSadrzaja}. uklonjenog sadržaja (pravilo: ${pravilo.brojUklonjenihDoSuspenzije} uklonjenih, trajanje ${pravilo.trajanjeSuspenzijeDana} dana).`;
}
