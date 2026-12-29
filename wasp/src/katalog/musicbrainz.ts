// MODUL: MusicBrainz (pozivi prema vanjskom API-ju)
/*
    MusicBrainz dopušta otprilike 1 zahtjev u sekundi i traži User-Agent s kontaktom.
    Zato svi pozivi idu kroz izvediPoRedu(): jedan za drugim, s razmakom od 1,1 s.
    User-Agent se čita iz MB_USER_AGENT (wasp/.env.server), inače vrijedi zadani.
*/
import { MB_TIMEOUT_MS, RAZMAK_MS, USER_AGENT } from "./konfiguracija";

const MB = "https://musicbrainz.org/ws/2";

export class MusicBrainzGreska extends Error {
  constructor(
    message: string,
    public preopterecen = false,
    public status?: number, // HTTP status, kad ga je MusicBrainz vratio
  ) {
    super(message);
  }
}

export type MbIzvodjac = {
  mbid: string;
  naziv: string;
  drzava: string | null;
  opis: string | null;
  rezultat: number; // 0-100, koliko se naziv podudara s upitom
};

// Dokumentacija pretrage: https://musicbrainz.org/doc/MusicBrainz_API/Search
// Primjer upita: https://musicbrainz.org/ws/2/artist?query=radiohead&fmt=json
type MbArtist = {
  id: string;
  name: string;
  score?: number;
  country?: string;
  type?: string;
  disambiguation?: string;
};

let red: Promise<unknown> = Promise.resolve();
let zadnjiPoziv = 0;

// Poziv čeka da prethodni završe i da prođe razmak od zadnjeg poziva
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
  red = rezultat.catch(() => undefined); // greška jednog poziva ne smije zaustaviti red
  return rezultat;
}

export async function mbGet<T>(putanja: string): Promise<T> {
  for (let pokusaj = 0; pokusaj < 3; pokusaj++) {
    let res: Response;
    try {
      res = await izvediPoRedu(() =>
        fetch(`${MB}${putanja}`, {
          headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
          signal: AbortSignal.timeout(MB_TIMEOUT_MS),
        }),
      );
    } catch {
      throw new MusicBrainzGreska("MusicBrainz nije dostupan.");
    }
    if (res.status === 503) {
      // nakon 503 čekamo dvostruko dulje prije svakog sljedećeg poziva
      zadnjiPoziv = Date.now() + RAZMAK_MS * 2 ** pokusaj;
      continue;
    }
    if (!res.ok)
      throw new MusicBrainzGreska(
        `MusicBrainz je vratio ${res.status}.`,
        false,
        res.status,
      );
    return res.json();
  }
  throw new MusicBrainzGreska("MusicBrainz je trenutno preopterećen.", true);
}

export async function pretraziIzvodjace(ime: string): Promise<MbIzvodjac[]> {
  const podaci = await mbGet<{ artists?: MbArtist[] }>(
    `/artist?query=${encodeURIComponent(ime)}&limit=5&fmt=json`, // TODO: odlučiti koliko kandidata vraćati i treba li ovisiti o kontekstu (npr. UI)
  );
  return (podaci.artists ?? []).map((a) => ({
    mbid: a.id,
    naziv: a.name,
    drzava: a.country ?? null,
    opis: a.disambiguation || a.type || null,
    rezultat: a.score ?? 0,
  }));
}
