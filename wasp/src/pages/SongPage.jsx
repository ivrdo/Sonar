// STRANICA: SongPage
/*
    Stranica pjesme. Adresa /songs/:id sadrži sifPjesma, a podatke dohvaća query
    dohvatiPjesmu. Prikazuje karticu pjesme (SongProfileCard) s poveznicama na
    izvođača i album te ocjene i recenzije pjesme. Ljuska (SubpageHeader, Sidebar, BottomTabs) je u App.tsx.
*/
import { useParams } from "react-router";
import { useQuery, dohvatiPjesmu } from "wasp/client/operations";
import { SongProfileCard } from "../components/SongProfileCard";
import { OcjeneIRecenzije } from "../ocjene/OcjeneIRecenzije";
import { naslovnicaAlbuma, trajanjeTekst } from "../katalog/pomocno";

export function SongPage() {
  const { id } = useParams();
  // Number("abc") je NaN: query ga odbija s 400, a stranica prikazuje "Song not found."
  const {
    data: pjesma,
    isLoading,
    error,
  } = useQuery(dohvatiPjesmu, { id: Number(id) });

  if (isLoading) {
    return <p className="text-tekst-druga desktop:p-6 p-4">Loading song...</p>;
  }

  if (error || !pjesma) {
    return (
      <p className="text-tekst-druga desktop:p-6 p-4">
        {error?.statusCode === 404 || error?.statusCode === 400
          ? "Song not found."
          : "Something went wrong. Please try again."}
      </p>
    );
  }

  return (
    <div className="desktop:p-6 p-4">
      <SongProfileCard
        sifStavka={pjesma.sifStavka}
        // Pjesma s albumom dobiva naslovnicu albuma; singl privremenu naslovnicu
        cover={naslovnicaAlbuma(pjesma.sifAlbum ?? pjesma.sifPjesma)}
        title={pjesma.nazPjesma}
        artist={pjesma.izvodjac.nazIzvodjaca}
        artistMbid={pjesma.izvodjac.mbid}
        album={
          pjesma.album
            ? { id: pjesma.album.sifAlbum, title: pjesma.album.nazAlbum }
            : null
        }
        duration={trajanjeTekst(pjesma.trajanje)}
      />

      <div className="mt-6">
        <OcjeneIRecenzije key={pjesma.sifStavka} sifStavka={pjesma.sifStavka} />
      </div>
    </div>
  );
}

export default SongPage;
