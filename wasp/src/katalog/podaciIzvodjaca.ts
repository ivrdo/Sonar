// Sastavljanje podataka o izvođaču za pozadinski dohvat
// Bez uvoza iz wasp/server, da ga Vitest može učitati.
// Pravila su ista kao pri početnom uvozu (scripts/importKatalog.ts).

import {
  dohvatiAlbume,
  dohvatiPjesme,
  jeMbid,
  type DohvaceniAlbum,
  type DohvacenaPjesma,
} from "./dohvat";
import {
  dohvatiOznake,
  dohvatiSlusatelje,
  popularnostIzSlusatelja,
  type OznakaIzvodjaca,
} from "./lastfm";
import { mbGet, MusicBrainzGreska } from "./musicbrainz";

// Granice iz početnog kataloga (125 izvođača): najmanje Verbalni Delikt, najviše Rihanna.
// Iste su kao pri uvozu, pa su popularnosti novih izvođača usporedive sa starima.
export const SLUSATELJI_NAJMANJE = 289;
export const SLUSATELJI_NAJVISE = 8_570_423;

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
  // Prvo Last.fm: ako izvođača ne zna, ne trošimo redove prema MusicBrainzu
  const slusatelji = await dohvatiSlusatelje(mbid);
  const oznake = await dohvatiOznake(mbid);

  const albumi = await dohvatiAlbume(mbid);
  const sPjesmama = [];
  for (const album of albumi) {
    sPjesmama.push({ ...album, pjesme: await dohvatiPjesme(album.mbid) });
  }

  return {
    albumi: sPjesmama,
    oznake,
    popularnost: popularnostIzSlusatelja(
      slusatelji,
      SLUSATELJI_NAJMANJE,
      SLUSATELJI_NAJVISE,
    ),
  };
}
