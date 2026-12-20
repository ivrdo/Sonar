// AKCIJE: zahtjev za dodavanje izvođača (UC-014), korak 1: pretraga MusicBrainza
import { HttpError } from "wasp/server";
import type { PretraziMusicBrainz } from "wasp/server/operations";
import {
  MusicBrainzGreska,
  pretraziIzvodjace,
  type MbIzvodjac,
} from "./musicbrainz";

export type Kandidat = MbIzvodjac & { uKatalogu: boolean };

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
    if (e instanceof MusicBrainzGreska) {
      throw new HttpError(e.preopterecen ? 503 : 502, e.message);
    }
    throw e;
  }

  // Označi one koji su već u našem katalogu (UI ih neće nuditi za dodavanje)
  const postojeci = await context.entities.Izvodjac.findMany({
    where: { mbid: { in: kandidati.map((k) => k.mbid) } },
    select: { mbid: true },
  });
  const postoji = new Set(postojeci.map((p) => p.mbid));

  return kandidati.map((k) => ({ ...k, uKatalogu: postoji.has(k.mbid) }));
};
