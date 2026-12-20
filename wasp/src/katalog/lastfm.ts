// Last.fm traži API ključ: LASTFM_API_KEY u wasp/.env.server, a na Renderu u postavkama servisa.
// Ključ je tajna: ne ispisuje se u porukama grešaka i ne ide u repozitorij.
// Bez uvoza iz wasp/server, da ga Vitest može učitati.

const LFM = "https://ws.audioscrobbler.com/2.0/";
const PAUZA_MS = 250;
const POPULARNOST_DNO = 0.05;
const POPULARNOST_VRH = 1;

export class LastFmGreska extends Error {}

export type OznakaIzvodjaca = { naziv: string; tezina: number }; // težina od 0 do 1

type LfmTopTags = {
  toptags?: { tag?: { name: string; count: number | string }[] };
};

type LfmInfo = { artist?: { stats?: { listeners?: number | string } } };

async function lfmGet<T>(metoda: string, mbid: string): Promise<T> {
  const kljuc = process.env.LASTFM_API_KEY;
  if (!kljuc) throw new LastFmGreska("Nedostaje LASTFM_API_KEY.");

  const upit = new URLSearchParams({
    method: metoda,
    mbid,
    api_key: kljuc,
    format: "json",
  });
  let res: Response;
  try {
    res = await fetch(`${LFM}?${upit}`, {
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new LastFmGreska("Last.fm nije dostupan."); // bez detalja: adresa sadrži ključ
  }
  await new Promise((r) => setTimeout(r, PAUZA_MS));
  if (!res.ok) throw new LastFmGreska(`Last.fm je vratio ${res.status}.`);

  const podaci = (await res.json()) as T & { error?: number; message?: string };
  if (podaci.error) {
    throw new LastFmGreska(`Last.fm: ${podaci.message ?? podaci.error}`);
  }
  return podaci;
}

// Oznake izvođača; count od 0 do 100 skalira se na težinu od 0 do 1 (kao u skripti)
export async function dohvatiOznake(mbid: string): Promise<OznakaIzvodjaca[]> {
  const podaci = await lfmGet<LfmTopTags>("artist.gettoptags", mbid);
  const poNazivu = new Map<string, number>();
  for (const t of podaci.toptags?.tag ?? []) {
    const naziv = t.name.toLowerCase().trim();
    const tezina = Math.min(1, Number(t.count) / 100);
    if (!naziv || !Number.isFinite(tezina) || tezina <= 0) continue;
    poNazivu.set(naziv, Math.max(tezina, poNazivu.get(naziv) ?? 0));
  }
  return [...poNazivu].map(([naziv, tezina]) => ({ naziv, tezina }));
}

export async function dohvatiSlusatelje(mbid: string): Promise<number> {
  const podaci = await lfmGet<LfmInfo>("artist.getinfo", mbid);
  const slusatelji = Number(podaci.artist?.stats?.listeners);
  if (!Number.isFinite(slusatelji) || slusatelji <= 0) {
    throw new LastFmGreska("Last.fm nema broj slušatelja za izvođača.");
  }
  return slusatelji;
}

// Popularnost 0,05 do 1: logaritamski između najmanjeg i najvećeg broja slušatelja
export function popularnostIzSlusatelja(
  slusatelji: number,
  najmanje: number,
  najvise: number,
): number {
  if (!Number.isFinite(slusatelji) || slusatelji <= 0) {
    throw new RangeError("Neispravan broj slušatelja.");
  }
  if (!(najmanje > 0) || !(najvise > najmanje)) {
    throw new RangeError("Neispravne granice broja slušatelja.");
  }
  const ogranicen = Math.min(Math.max(slusatelji, najmanje), najvise);
  const x =
    (Math.log(ogranicen) - Math.log(najmanje)) /
    (Math.log(najvise) - Math.log(najmanje));
  return POPULARNOST_DNO + (POPULARNOST_VRH - POPULARNOST_DNO) * x;
}
