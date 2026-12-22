// KOMPONENTA: SongProfileCard
/*
    Kartica pjesme na vrhu stranice pjesme: naslovnica lijevo, a desno naslov,
    izvođač (poveznica), album (poveznica) ili "Single" i trajanje.
    Isti izgled kao AlbumProfileCard.
    Ocjena i gumbi Like dodaju se kad bude gotova komponenta ocjena.

    Props: cover, title, artist, artistMbid, album (null za singl),
    duration (npr. "4:12", prazno ako nije poznato)
*/
import { Link } from "wasp/client/router";

type SongProfileCardProps = {
  cover: string;
  title: string;
  artist: string;
  artistMbid: string;
  album: { id: number; title: string } | null;
  duration: string;
};

export function SongProfileCard({
  cover,
  title,
  artist,
  artistMbid,
  album,
  duration,
}: SongProfileCardProps) {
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
            Song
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
            {" · "}
            {album ? (
              <Link
                to="/albums/:id"
                params={{ id: String(album.id) }}
                className="hover:underline"
              >
                {album.title}
              </Link>
            ) : (
              "Single"
            )}
            {duration ? ` · ${duration}` : ""}
          </p>
        </div>
      </div>
    </section>
  );
}

export default SongProfileCard;
