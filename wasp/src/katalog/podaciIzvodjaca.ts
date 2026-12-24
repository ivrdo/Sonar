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

// Granice iz ListenBrainza za početnih 125 izvođača kataloga (22. 12. 2026.):
// najmanje 1 korisnik, najviše Radiohead.
export const KORISNICI_NAJMANJE = 1;
export const KORISNICI_NAJVISE = 461_120;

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

// Ponavlja poziv samo kod privremenih grešaka vanjskih servisa (preopterećenje, nedostupnost).
// Svaka druga greška odmah izlazi van.
export async function ponoviPrivremeno<T>(
  poziv: () => Promise<T>,
  pokusaja = 3,
  cekanjeMs = 20_000,
): Promise<T> {
  for (let pokusaj = 1; ; pokusaj++) {
    try {
      return await poziv();
    } catch (e) {
      const privremena =
        e instanceof MusicBrainzGreska || e instanceof ListenBrainzGreska;
      if (!privremena || pokusaj >= pokusaja) throw e;
      await new Promise((r) => setTimeout(r, cekanjeMs));
    }
  }
}
