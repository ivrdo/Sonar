// KOMPONENTA: AlbumProfileCard
/*
    Kartica albuma na vrhu stranice albuma: naslovnica lijevo, a desno vrsta i godina,
    naslov, izvođač (poveznica na njegovu stranicu), broj pjesama i trajanje.
    Isti izgled kao ArtistProfileCard, samo je slika kvadratna, a ne okrugla.
    Ocjenu i Like dohvaća query dohvatiOcjene.

    Props: sifStavka, cover, title, artist, artistMbid, year (može biti null),
    songCount, duration (npr. "42 min", prazno ako nije poznato)
*/
import { dohvatiOcjene, useQuery } from "wasp/client/operations";
import { Link } from "wasp/client/router";
import { GumbSvidja } from "../ocjene/GumbSvidja";
import { ProsjekTekst } from "../ocjene/ProsjekTekst";

type AlbumProfileCardProps = {
  sifStavka: number;
  cover: string;
  title: string;
  artist: string;
  artistMbid: string;
  year: number | null;
  songCount: number;
  duration: string;
};

export function AlbumProfileCard({
  sifStavka,
  cover,
  title,
  artist,
  artistMbid,
  year,
  songCount,
  duration,
}: AlbumProfileCardProps) {
  const { data: ocjene } = useQuery(dohvatiOcjene, { sifStavka });

  return (
    <section className="border-rubovi-1 bg-bijela rounded-xl border p-4">
      <div className="flex items-center gap-4">
        <img
          src={cover}
          alt=""
          className="h-24 w-24 shrink-0 rounded-xl object-cover"
        />

        <div className="min-w-0">
          <p className="text-tekst-druga desktop:text-[11px] text-[15px]">
            {["Album", year].filter(Boolean).join(" · ")}
          </p>
          <h2 className="text-tekst-prva desktop:text-xl text-[26px] leading-tight font-bold tracking-tight">
            {title}
          </h2>
          <p className="text-tekst-druga desktop:text-[11px] text-[15px]">
            <Link
              to="/artists/:id"
              params={{ id: artistMbid }}
              className="text-tekst-prva font-bold hover:underline"
            >
              {artist}
            </Link>
            {` · ${songCount} ${songCount === 1 ? "song" : "songs"}`}
            {duration ? ` · ${duration}` : ""}
          </p>
          <p className="text-tekst-druga desktop:text-[11px] text-[15px]">
            <ProsjekTekst ocjene={ocjene} />
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <GumbSvidja sifStavka={sifStavka} svidja={ocjene?.svidja ?? false} />
      </div>
    </section>
  );
}

export default AlbumProfileCard;
