// STRANICA: AlbumPage
/*
    Stranica albuma. Adresa /albums/:id sadrži sifAlbum, a podatke dohvaća query
    dohvatiAlbum. Raspored kao na stranici izvođača: kartica albuma, ispod nje popis
    pjesama (isti PopularSongs, samo s naslovom "Tracklist"), pa ocjene i recenzije.
    Ljuska (SubpageHeader, Sidebar, BottomTabs) je u App.tsx.
    Pjesme su poredane po sifPjesma, jer shema nema redni broj pjesme na albumu.
*/
import { useParams } from "react-router";
import { useQuery, dohvatiAlbum } from "wasp/client/operations";
import { AlbumProfileCard } from "../components/AlbumProfileCard";
import { OcjeneIRecenzije } from "../ocjene/OcjeneIRecenzije";
import PopularSongs from "../components/PopularSongs";
import { naslovnicaAlbuma, trajanjeTekst } from "../katalog/pomocno";

export function AlbumPage() {
  const { id } = useParams();
  // Number("abc") je NaN: query ga odbija s 400, a stranica prikazuje "Album not found."
  const {
    data: album,
    isLoading,
    error,
  } = useQuery(dohvatiAlbum, { id: Number(id) });

  if (isLoading) {
    return <p className="text-tekst-druga desktop:p-6 p-4">Loading album...</p>;
  }

  if (error || !album) {
    return (
      <p className="text-tekst-druga desktop:p-6 p-4">
        {error?.statusCode === 404 || error?.statusCode === 400
          ? "Album not found."
          : "Something went wrong. Please try again."}
      </p>
    );
  }

  const cover = naslovnicaAlbuma(album.sifAlbum);
  const ukupnoSekundi = album.pjesme.reduce(
    (zbroj, p) => zbroj + (p.trajanje ?? 0),
    0,
  );
  const songs = album.pjesme.map((p) => ({
    id: p.sifPjesma,
    sifStavka: p.sifStavka,
    title: p.nazPjesma,
    album: album.nazAlbum,
    type: "Album",
    cover,
    duration: trajanjeTekst(p.trajanje),
  }));

  return (
    <div className="desktop:p-6 p-4">
      <AlbumProfileCard
        sifStavka={album.sifStavka}
        cover={cover}
        title={album.nazAlbum}
        artist={album.izvodjac.nazIzvodjaca}
        artistMbid={album.izvodjac.mbid}
        year={album.godinaIzdanja}
        songCount={songs.length}
        duration={
          ukupnoSekundi > 0 ? `${Math.round(ukupnoSekundi / 60)} min` : ""
        }
      />

      <div className="mt-6">
        {songs.length > 0 ? (
          <PopularSongs songs={songs} title="Tracklist" />
        ) : (
          <p className="text-tekst-druga">
            No songs in the catalog for this album yet.
          </p>
        )}
      </div>

      <div className="mt-6">
        <OcjeneIRecenzije key={album.sifStavka} sifStavka={album.sifStavka} />
      </div>
    </div>
  );
}

export default AlbumPage;
