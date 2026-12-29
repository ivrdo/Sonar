import type { KorisnikUloga } from "@prisma/client";

export const DOPUSTENE_ULOGE: KorisnikUloga[] = [
  "SLUSATELJ",
  "MODERATOR",
  "ADMINISTRATOR",
];

type KorisnikPodatci = { sifra: number; status: string };

// Vraća poruku greške ili null ako je promjena dopuštena.
export function adminProvjeriPromjenuUloge(
  sifAdmin: number,
  korisnickiPodatci: KorisnikPodatci,
  novaUloga: string,
): string | null {
  if (sifAdmin === korisnickiPodatci.sifra)
    return "Nije dozvoljeno mijenjati vlastitu ulogu.";
  if (korisnickiPodatci.status === "OBRISAN")
    return "Taj korisnik više ne postoji.";
  if (!DOPUSTENE_ULOGE.includes(novaUloga as KorisnikUloga))
    return "Ovo nije uloga koju administrator može dodijeliti za korisnika!";
  return null;
}

export function adminProvjeriDeaktivaciju(
  sifAdmin: number,
  korisnickiPodatci: KorisnikPodatci,
): string | null {
  if (sifAdmin === korisnickiPodatci.sifra)
    return "Administrator ne smije samog sebe deaktivirati.";
  if (
    korisnickiPodatci.status !== "AKTIVAN" &&
    korisnickiPodatci.status !== "SUSPENDIRAN"
  )
    return "Račun je već deaktiviran.";
  return null;
}

export function podaciZaUlogu(novaUloga: KorisnikUloga) {
  return {
    uloga: novaUloga,
    zastupaMbid: null,
    upravljaSifMjestoKoncerta: null,
  };
}

// Pravilo suspenzije (F-044): obje vrijednosti moraju biti pozitivni cijeli brojevi.
// Vrijednosti dolaze iz obrasca pa mogu biti i tekst; Number ih pretvara u broj.
export function provjeriPraviloSuspenzije(
  broj: unknown,
  trajanje: unknown,
): string | null {
  const brojUklonjenih = Number(broj);
  const trajanjeDana = Number(trajanje);
  if (!Number.isInteger(brojUklonjenih) || brojUklonjenih <= 0) {
    return "Broj uklonjenih sadržaja mora biti pozitivan cijeli broj.";
  }
  if (!Number.isInteger(trajanjeDana) || trajanjeDana <= 0) {
    return "Trajanje suspenzije mora biti pozitivan cijeli broj dana.";
  }
  return null;
}
