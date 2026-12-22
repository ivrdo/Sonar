// KOMPONENTA PopularSongs (dizajn 3.3)
/*
    Popis najpopularnijih pjesama izvođača u bijeloj kartici. Svaki red ima redni
    broj, naslovnicu, naslov, "album · vrsta", ocjenu, trajanje (samo desktop),
    srce (like) i plus.

    Props:
    - songs: popis pjesama (id, title, album, type, cover, rating, duration, liked)

    Srce je u svakom redu zasebno (SongRow ima svoj useState), isto kao Like
    na kartici izvođača. Plus zasad nema funkciju.

    Koriste se Tailwind klase:
    - mb-3 text-lg font-bold text-tekst-prva: naslov dijela (desktop manji)
    - overflow-hidden rounded-xl border border-rubovi-1 bg-bijela: bijela kartica
    - divide-y divide-rubovi-1: tanka crta između redova
    - flex items-center gap-3: red u jednom retku
    - w-5 text-center text-sm text-tekst-treća: redni broj
    - h-11 w-11 rounded-lg object-cover: naslovnica (desktop manja)
    - min-w-0 flex-1 + truncate: naslov se skrati umjesto da razvuče red
    - hidden desktop:inline: trajanje se vidi samo na desktopu
    - h-8 w-8 rounded-lg hover:bg-akcent-blijedi: gumbi srce i plus
    - bg-current + mask: srce se oboji bojom teksta (text-akcent kad je lajkano)
*/

import { useState } from "react";
import { Link } from "wasp/client/router";

export type Song = {
  id: number;
  title: string;
  album: string;
  type: "Album" | "EP" | "Single" | "Live";
  cover: string;
  rating: number | null; // null ako pjesma još nema ocjena
  duration: string;
  liked: boolean;
};

type PopularSongsProps = {
  songs: Song[];
  title?: string; // zadano "Popular songs"
};

type SongRowProps = {
  number: number;
  song: Song;
};

// Jedan red popisa. Pamti je li pjesma lajkana.
function SongRow({ number, song }: SongRowProps) {
  const [isLiked, setIsLiked] = useState(song.liked);

  return (
    <li className="desktop:px-3 desktop:py-2 flex items-center gap-3 px-4 py-3">
      <span className="text-tekst-treća desktop:text-[10px] w-5 text-center text-sm">
        {number}
      </span>

      <img
        src={song.cover}
        alt=""
        className="desktop:h-8 desktop:w-8 h-11 w-11 rounded-lg object-cover"
      />

      <div className="min-w-0 flex-1">
        <Link
          to="/songs/:id"
          params={{ id: String(song.id) }}
          className="text-tekst-prva desktop:text-[11px] block truncate text-[15px] font-semibold hover:underline"
        >
          {song.title}
        </Link>
        <p className="text-tekst-druga desktop:text-[10px] truncate text-[13px]">
          {song.album} · {song.type}
        </p>
      </div>

      {/* Ocjena se prikazuje samo ako postoji (null = pjesma još nema ocjena) */}
      {song.rating !== null && (
        <span className="text-tekst-druga desktop:text-[10px] text-sm">
          ★ {song.rating.toFixed(1)}
        </span>
      )}
      <span className="text-tekst-druga desktop:inline desktop:text-[10px] hidden text-sm">
        {song.duration}
      </span>

      <button
        type="button"
        onClick={() => setIsLiked(!isLiked)}
        aria-pressed={isLiked}
        aria-label={isLiked ? "Remove like" : "Like song"}
        className={
          "hover:bg-akcent-blijedi focus-visible:ring-akcent flex h-8 w-8 items-center justify-center rounded-lg transition focus-visible:ring-2 focus-visible:outline-none " +
          (isLiked ? "text-akcent" : "text-tekst-prva")
        }
      >
        <span
          className="h-4 w-4 bg-current"
          style={{
            maskImage: `url(${isLiked ? "/dizajn/ikone/heartf.svg" : "/dizajn/ikone/heart.svg"})`,
            WebkitMaskImage: `url(${isLiked ? "/dizajn/ikone/heartf.svg" : "/dizajn/ikone/heart.svg"})`,
            maskRepeat: "no-repeat",
            WebkitMaskRepeat: "no-repeat",
            maskSize: "contain",
            WebkitMaskSize: "contain",
            maskPosition: "center",
            WebkitMaskPosition: "center",
          }}
        />
      </button>

      <button
        type="button"
        aria-label="Add song"
        className="hover:bg-akcent-blijedi focus-visible:ring-akcent flex h-8 w-8 items-center justify-center rounded-lg transition focus-visible:ring-2 focus-visible:outline-none"
      >
        <img src="/dizajn/ikone/plus.svg" alt="" className="h-4 w-4" />
      </button>
    </li>
  );
}
export function PopularSongs({
  songs,
  title = "Popular songs",
}: PopularSongsProps) {
  // Ako nema pjesama, cijeli dio se ne prikazuje
  if (songs.length === 0) {
    return null;
  }

  return (
    <section>
      <h2 className="text-tekst-prva desktop:mb-2 desktop:text-xs mb-3 text-lg font-bold">
        {title}
      </h2>

      <ul className="divide-rubovi-1 border-rubovi-1 bg-bijela divide-y overflow-hidden rounded-xl border">
        {songs.map((song, index) => (
          <SongRow key={song.id} number={index + 1} song={song} />
        ))}
      </ul>
    </section>
  );
}

export default PopularSongs;
