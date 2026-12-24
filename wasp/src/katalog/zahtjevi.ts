// AKCIJE: zahtjev za dodavanje izvođača (UC-014): pretraga MusicBrainza i spremanje odabranog
import { HttpError } from "wasp/server";
import { dohvatiPodatkeIzvodjaca } from "wasp/server/jobs";
import type {
  DodajIzvodjaca,
  DohvatiStanjeZahtjeva,
  PretraziMusicBrainz,
} from "wasp/server/operations";
import { jeMbid } from "./dohvat";
import {
  MusicBrainzGreska,
  pretraziIzvodjace,
  type MbIzvodjac,
} from "./musicbrainz";
import { dohvatiNazivIzvodjaca } from "./podaciIzvodjaca";

export type Kandidat = MbIzvodjac & { uKatalogu: boolean };

export type StanjeZahtjeva = {
  mbid: string;
  stanjeDohvata: "U_OBRADI" | "DOHVACEN" | "NEUSPJELO";
};

function uHttpGresku(e: unknown): unknown {
  if (e instanceof MusicBrainzGreska) {
    return new HttpError(e.preopterecen ? 503 : 502, e.message);
  }
  return e;
}

function jeGreskaJedinstvenosti(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    (e as { code?: string }).code === "P2002"
  );
}

export const pretraziMusicBrainz: PretraziMusicBrainz<
  { ime: string },
  Kandidat[]
> = async (args, context) => {
  if (!context.user) {
    throw new HttpError(401, "Za zahtjev za izvođača morate biti prijavljeni.");
  }
  if (context.user.status !== "AKTIVAN") {
    throw new HttpError(403, "Vaš račun nema pravo slanja zahtjeva.");
  }

  const ime = typeof args?.ime === "string" ? args.ime.trim() : "";
  if (ime.length < 2 || ime.length > 100) {
    throw new HttpError(
      400,
      "Naziv izvođača mora imati između 2 i 100 znakova.",
    );
  }

  let kandidati: MbIzvodjac[];
  try {
    kandidati = await pretraziIzvodjace(ime);
  } catch (e) {
    throw uHttpGresku(e);
  }

  // Označi one koji su već u našem katalogu (UI ih neće nuditi za dodavanje)
  const postojeci = await context.entities.Izvodjac.findMany({
    where: { mbid: { in: kandidati.map((k) => k.mbid) } },
    select: { mbid: true },
  });
  const postoji = new Set(postojeci.map((p) => p.mbid));

  return kandidati.map((k) => ({ ...k, uKatalogu: postoji.has(k.mbid) }));
};

export const dodajIzvodjaca: DodajIzvodjaca<
  { mbid: string },
  StanjeZahtjeva
> = async (args, context) => {
  if (!context.user) {
    throw new HttpError(401, "Za zahtjev za izvođača morate biti prijavljeni.");
  }
  if (context.user.status !== "AKTIVAN") {
    throw new HttpError(403, "Vaš račun nema pravo slanja zahtjeva.");
  }
  if (!jeMbid(args?.mbid)) {
    throw new HttpError(400, "Neispravan MBID izvođača.");
  }
  const mbid = args.mbid.toLowerCase();

  const postojeci = await context.entities.Izvodjac.findUnique({
    where: { mbid },
  });

  // Već u katalogu ili u obradi: ne dohvaćamo dvaput
  if (postojeci && postojeci.stanjeDohvata !== "NEUSPJELO") {
    return { mbid, stanjeDohvata: postojeci.stanjeDohvata };
  }

  if (postojeci) {
    // Ponovni pokušaj nakon neuspjeha. Uvjet u updateMany sprječava dva joba pri dvostrukom kliku.
    const promijenjeno = await context.entities.Izvodjac.updateMany({
      where: { mbid, stanjeDohvata: "NEUSPJELO" },
      data: { stanjeDohvata: "U_OBRADI" },
    });
    if (promijenjeno.count === 0) return { mbid, stanjeDohvata: "U_OBRADI" };
  } else {
    // Naziv uzimamo od MusicBrainza, ne od preglednika
    let naziv: string;
    try {
      naziv = await dohvatiNazivIzvodjaca(mbid);
    } catch (e) {
      throw uHttpGresku(e);
    }
    try {
      await context.entities.Izvodjac.create({
        data: {
          mbid,
          nazIzvodjaca: naziv,
          stanjeDohvata: "U_OBRADI",
          stavka: { create: { tip: "IZVODJAC" } },
        },
      });
    } catch (e) {
      // istodobni zahtjev je već stvorio izvođača i on zakazuje dohvat
      if (jeGreskaJedinstvenosti(e)) return { mbid, stanjeDohvata: "U_OBRADI" };
      throw e;
    }
  }

  try {
    await dohvatiPodatkeIzvodjaca.submit({ mbid }, { retryLimit: 2 });
  } catch {
    await context.entities.Izvodjac.update({
      where: { mbid },
      data: { stanjeDohvata: "NEUSPJELO" },
    });
    throw new HttpError(
      500,
      "Zahtjev nije mogao biti zakazan. Pokušajte ponovno.",
    );
  }
  return { mbid, stanjeDohvata: "U_OBRADI" };
};

export const dohvatiStanjeZahtjeva: DohvatiStanjeZahtjeva<
  { mbid: string },
  StanjeZahtjeva | null
> = async (args, context) => {
  if (!context.user) {
    throw new HttpError(401, "Za zahtjev za izvođača morate biti prijavljeni.");
  }
  if (!jeMbid(args?.mbid)) {
    throw new HttpError(400, "Neispravan MBID izvođača.");
  }
  return context.entities.Izvodjac.findUnique({
    where: { mbid: args.mbid.toLowerCase() },
    select: { mbid: true, stanjeDohvata: true },
  });
};
