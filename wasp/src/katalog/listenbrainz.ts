// ListenBrainz (oznake i broj slušatelja izvođača)
// Zamjenjuje Last.fm, koji od prosinca 2026. traži Pro pretplatu za pozive API-ja.
// Javni endpointi ListenBrainza rade bez ključa.
// Bez uvoza iz wasp/server, da ga Vitest može učitati.

import { jeMbid } from "./dohvat";
import {
  LB_TIMEOUT_MS,
  POPULARNOST_DNO,
  POPULARNOST_VRH,
  RAZMAK_MS,
  USER_AGENT,
  POKUSAJA_ODGOVORA_LB,
} from "./konfiguracija";

const LB = "https://api.listenbrainz.org/1";

export class ListenBrainzGreska extends Error {
  constructor(
    message: string,
    public status?: number, // HTTP status, kad ga je ListenBrainz vratio
  ) {
    super(message);
  }
}

export type OznakaIzvodjaca = { naziv: string; tezina: number }; // težina od 0 do 1

type LbMetapodaci = { tag?: { artist?: { tag: string; count: number }[] } };
type LbPopularnost = { total_user_count: number | null };

// Pozivi idu jedan za drugim s razmakom (kao u musicbrainz.ts), pa ni istodobni jobovi ne prekoračuju ograničenje od jednog poziva u sekundi.
let red: Promise<unknown> = Promise.resolve();
let zadnjiPoziv = 0;

function izvediPoRedu<T>(poziv: () => Promise<T>): Promise<T> {
  const rezultat = red.then(async () => {
    const cekaj = zadnjiPoziv + RAZMAK_MS - Date.now();
    if (cekaj > 0) await new Promise((r) => setTimeout(r, cekaj));
    try {
      return await poziv();
    } finally {
      zadnjiPoziv = Date.now();
    }
  });
  red = rezultat.catch(() => undefined);
  return rezultat;
}

async function lbZahtjev<T>(putanja: string, tijelo?: unknown): Promise<T> {
  for (let pokusaj = 1; ; pokusaj++) {
    let res: Response;
    try {
      res = await izvediPoRedu(() =>
        fetch(`${LB}${putanja}`, {
          method: tijelo === undefined ? "GET" : "POST",
          headers: {
            "User-Agent": USER_AGENT,
            Accept: "application/json",
            ...(tijelo === undefined
              ? {}
              : { "Content-Type": "application/json" }),
          },
          body: tijelo === undefined ? undefined : JSON.stringify(tijelo),
          signal: AbortSignal.timeout(LB_TIMEOUT_MS), // ListenBrainz zna odgovarati sporo (nekad oko 9 s)
        }),
      );
    } catch {
      throw new ListenBrainzGreska("ListenBrainz nije dostupan.");
    }
    if (res.status === 429) {
      throw new ListenBrainzGreska(
        "ListenBrainz je ograničio broj zahtjeva (429).",
        429,
      );
    }
    if (!res.ok) {
      throw new ListenBrainzGreska(
        `ListenBrainz je vratio ${res.status}.`,
        res.status,
      );
    }
    try {
      return (await res.json()) as T;
    } catch {
      // Ponekad stigne HTML umjesto JSON-a (uz status 200). Ponovimo poziv, a nakon zadnjeg pokušaja
      // bacamo grešku sa statusom 502, koju ponoviPrivremeno smatra privremenom.
      if (pokusaj >= POKUSAJA_ODGOVORA_LB) {
        throw new ListenBrainzGreska(
          "ListenBrainz je vratio odgovor koji nije JSON.",
          502,
        );
      }
    }
  }
}

// Oznake izvođača (MusicBrainz oznake preko ListenBrainza). Težina je brojač podijeljen s najvećim brojačem (najjača oznaka = 1), kao što je Last.fm brojač najjače oznake bio 100.
export async function dohvatiOznake(mbid: string): Promise<OznakaIzvodjaca[]> {
  if (!jeMbid(mbid)) throw new Error(`Neispravan MBID: ${mbid}`);
  const odgovor = await lbZahtjev<LbMetapodaci[]>(
    `/metadata/artist/?artist_mbids=${mbid}&inc=artist%20tag`,
  );
  const oznake = odgovor[0]?.tag?.artist ?? [];
  const najvise = Math.max(
    0,
    ...oznake.map((o) => Number(o.count)).filter(Number.isFinite),
  );
  if (najvise <= 0) return [];

  const poNazivu = new Map<string, number>();
  for (const o of oznake) {
    const naziv = o.tag.toLowerCase().trim();
    const tezina = Math.min(1, Number(o.count) / najvise);
    if (!naziv || !Number.isFinite(tezina) || tezina <= 0) continue;
    poNazivu.set(naziv, Math.max(tezina, poNazivu.get(naziv) ?? 0));
  }
  return [...poNazivu].map(([naziv, tezina]) => ({ naziv, tezina }));
}

// Broj različitih slušatelja; null kad ListenBrainz nema podataka o izvođaču
export async function dohvatiBrojKorisnika(
  mbid: string,
): Promise<number | null> {
  if (!jeMbid(mbid)) throw new Error(`Neispravan MBID: ${mbid}`);
  const odgovor = await lbZahtjev<LbPopularnost[]>("/popularity/artist", {
    artist_mbids: [mbid],
  });
  const korisnika = Number(odgovor[0]?.total_user_count);
  return Number.isFinite(korisnika) && korisnika > 0 ? korisnika : null;
}

// Popularnost od 0,05 do 1, ista formula kao pri početnom uvozu: logaritamski između granica.
// Bez podataka (null) izvođač dobiva najnižu popularnost.
export function popularnostIzKorisnika(
  korisnika: number | null,
  najmanje: number,
  najvise: number,
): number {
  if (!(najmanje > 0) || !(najvise > najmanje)) {
    throw new RangeError("Neispravne granice broja korisnika.");
  }
  if (korisnika === null || !(korisnika > 0)) return POPULARNOST_DNO;
  const ogranicen = Math.min(Math.max(korisnika, najmanje), najvise);
  const x =
    (Math.log(ogranicen) - Math.log(najmanje)) /
    (Math.log(najvise) - Math.log(najmanje));
  return POPULARNOST_DNO + (POPULARNOST_VRH - POPULARNOST_DNO) * x;
}
