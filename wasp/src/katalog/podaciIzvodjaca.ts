// Sastavljanje podataka o izvođaču za pozadinski dohvat
// Bez uvoza iz wasp/server, da ga Vitest može učitati.
// Pravila su ista kao pri početnom uvozu (scripts/importKatalog.ts).
// Oznake i popularnost: ListenBrainz (Last.fm traži Pro pretplatu).

import {
  dohvatiAlbume,
  dohvatiPjesme,
  jeMbid,
  type DohvaceniAlbum,
  type DohvacenaPjesma,
} from "./dohvat";
import {
  dohvatiBrojKorisnika,
  dohvatiOznake,
  ListenBrainzGreska,
  popularnostIzKorisnika,
  type OznakaIzvodjaca,
} from "./listenbrainz";
import { mbGet, MusicBrainzGreska } from "./musicbrainz";
import {
  CEKANJE_IZMEDU_POKUSAJA_MS,
  KORISNICI_NAJMANJE,
  KORISNICI_NAJVISE,
  POKUSAJA_DOHVATA,
} from "./konfiguracija";

export type PodaciIzvodjaca = {
  albumi: (DohvaceniAlbum & { pjesme: DohvacenaPjesma[] })[];
  oznake: OznakaIzvodjaca[];
  popularnost: number;
};

export async function dohvatiNazivIzvodjaca(mbid: string): Promise<string> {
  if (!jeMbid(mbid)) throw new Error(`Neispravan MBID: ${mbid}`);
  const izvodjac = await mbGet<{ name?: string }>(`/artist/${mbid}?fmt=json`);
  if (!izvodjac.name) {
    throw new MusicBrainzGreska("MusicBrainz nema naziv za traženog izvođača.");
  }
  return izvodjac.name;
}

export async function skupiPodatkeIzvodjaca(
  mbid: string,
): Promise<PodaciIzvodjaca> {
  // Prvo ListenBrainz (ne troši red prema MusicBrainzu)
  const korisnika = await dohvatiBrojKorisnika(mbid);
  const oznake = await dohvatiOznake(mbid);

  const albumi = await dohvatiAlbume(mbid);
  const sPjesmama = [];
  for (const album of albumi) {
    sPjesmama.push({ ...album, pjesme: await dohvatiPjesme(album.mbid) });
  }

  return {
    albumi: sPjesmama,
    oznake,
    popularnost: popularnostIzKorisnika(
      korisnika,
      KORISNICI_NAJMANJE,
      KORISNICI_NAJVISE,
    ),
  };
}

// Greške klijenta (4xx, npr. 400 ili 404) se ne ispravljaju ponavljanjem, pa se ne ponavljaju. Iznimka je 429 (ograničenje broja zahtjeva). Greške bez statusa (nema veze, istek vremena) i 5xx ponavljaju se.
function jePrivremena(e: unknown): boolean {
  if (!(e instanceof MusicBrainzGreska || e instanceof ListenBrainzGreska)) {
    return false;
  }
  return e.status === undefined || e.status >= 500 || e.status === 429;
}

// Ponavlja poziv samo kod privremenih grešaka vanjskih servisa (preopterećenje, nedostupnost). Svaka druga greška odmah izlazi van.
export async function ponoviPrivremeno<T>(
  poziv: () => Promise<T>,
  pokusaja = POKUSAJA_DOHVATA,
  cekanjeMs = CEKANJE_IZMEDU_POKUSAJA_MS,
): Promise<T> {
  for (let pokusaj = 1; ; pokusaj++) {
    try {
      return await poziv();
    } catch (e) {
      if (!jePrivremena(e) || pokusaj >= pokusaja) throw e;
      await new Promise((r) => setTimeout(r, cekanjeMs));
    }
  }
}
