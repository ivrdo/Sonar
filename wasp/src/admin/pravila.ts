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
