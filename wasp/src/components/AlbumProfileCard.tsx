// KOMPONENTA: AlbumProfileCard
/*
    Kartica albuma na vrhu stranice albuma: naslovnica lijevo, a desno vrsta i godina,
    naslov, izvođač (poveznica na njegovu stranicu), broj pjesama i trajanje.
    Isti izgled kao ArtistProfileCard, samo je slika kvadratna, a ne okrugla.
    Ocjena i gumbi Like dodaju se kad bude gotova komponenta ocjena.

    Props: cover, title, artist, artistMbid, year (može biti null),
    songCount, duration (npr. "42 min", prazno ako nije poznato)
*/
import { Link } from "wasp/client/router";

type AlbumProfileCardProps = {
  cover: string;
  title: string;
  artist: string;
  artistMbid: string;
  year: number | null;
  songCount: number;
  duration: string;
};

export function AlbumProfileCard({
  cover,
  title,
  artist,
  artistMbid,
  year,
  songCount,
  duration,
}: AlbumProfileCardProps) {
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
        </div>
      </div>
    </section>
  );
}

export default AlbumProfileCard;
