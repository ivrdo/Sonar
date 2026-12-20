// Čiste funkcije bez uvoza iz wasp/server, da ih Vitest može učitati.
// Pravila su ista kao u scripts/importKatalog.ts: najviše 3 najnovija studijska albuma, a pjesme su s prvog medija službenog izdanja albuma. Pozivi idu kroz mbGet(), koji pazi na razmak od 1,1 s.

import { mbGet } from "./musicbrainz";

export const NAJVISE_ALBUMA = 3;
const VELICINA_STRANICE = 100;
const NAJVISE_STRANICA = 5;
const GODINA_MIN = 1800;
const GODINA_MAX = 2100;

const MBID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function jeMbid(vrijednost: unknown): vrijednost is string {
  return typeof vrijednost === "string" && MBID.test(vrijednost);
}

export type DohvaceniAlbum = {
  mbid: string;
  naziv: string;
  godina: number | null;
};

export type DohvacenaPjesma = {
  mbid: string;
  naziv: string;
  trajanje: number | null; // u sekundama
};

type MbReleaseGroup = {
  id: string;
  title: string;
  "first-release-date"?: string;
  "secondary-types"?: string[];
};

type MbReleaseGroupOdgovor = {
  "release-group-count": number;
  "release-groups"?: MbReleaseGroup[];
};

type MbTrack = {
  title: string;
  length?: number | null; // u milisekundama
  recording?: { id: string };
};

type MbReleaseOdgovor = {
  releases?: { media?: { tracks?: MbTrack[] }[] }[];
};

function godinaIzDatuma(datum: string | undefined): number | null {
  const godina = Number((datum ?? "").slice(0, 4));
  return Number.isInteger(godina) &&
    godina >= GODINA_MIN &&
    godina <= GODINA_MAX
    ? godina
    : null;
}

// Najnoviji prvi, albumi bez godine na kraju, a jednaki po mbid-u (stabilan redoslijed)
function usporediAlbume(a: DohvaceniAlbum, b: DohvaceniAlbum): number {
  if (a.godina === null && b.godina === null) return a.mbid < b.mbid ? -1 : 1;
  if (a.godina === null) return 1;
  if (b.godina === null) return -1;
  if (a.godina !== b.godina) return b.godina - a.godina;
  return a.mbid < b.mbid ? -1 : 1;
}

export async function dohvatiAlbume(
  izvodjacMbid: string,
): Promise<DohvaceniAlbum[]> {
  if (!jeMbid(izvodjacMbid))
    throw new Error(`Neispravan MBID: ${izvodjacMbid}`);

  const sve: MbReleaseGroup[] = [];
  let ukupno = 0;
  let pomak = 0;
  do {
    const rez = await mbGet<MbReleaseGroupOdgovor>(
      `/release-group?artist=${izvodjacMbid}&type=album&limit=${VELICINA_STRANICE}&offset=${pomak}&fmt=json`,
    );
    ukupno = rez["release-group-count"];
    sve.push(...(rez["release-groups"] ?? []));
    pomak += VELICINA_STRANICE;
  } while (pomak < ukupno && pomak < NAJVISE_STRANICA * VELICINA_STRANICE);

  return sve
    .filter((a) => (a["secondary-types"] ?? []).length === 0) // samo studijski albumi
    .map((a) => ({
      mbid: a.id,
      naziv: a.title,
      godina: godinaIzDatuma(a["first-release-date"]),
    }))
    .sort(usporediAlbume)
    .slice(0, NAJVISE_ALBUMA);
}

export async function dohvatiPjesme(
  albumMbid: string,
): Promise<DohvacenaPjesma[]> {
  if (!jeMbid(albumMbid)) throw new Error(`Neispravan MBID: ${albumMbid}`);

  const rez = await mbGet<MbReleaseOdgovor>(
    `/release?release-group=${albumMbid}&status=official&inc=recordings&limit=1&fmt=json`,
  );
  const pjesme = rez.releases?.[0]?.media?.[0]?.tracks ?? [];
  return pjesme.flatMap((t) =>
    t.recording?.id
      ? [
          {
            mbid: t.recording.id,
            naziv: t.title,
            trajanje:
              typeof t.length === "number" ? Math.round(t.length / 1000) : null,
          },
        ]
      : [],
  );
}
