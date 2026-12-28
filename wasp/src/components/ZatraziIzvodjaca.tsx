// Prikazuje se na stranici pretrage kad nema rezultata.
// Tijek: gumb "Request an artist" traži kandidate na MusicBrainzu, korisnik bira jednog
// i klikne "Add". Poslužitelj ga sprema sa stanjem U_OBRADI i u pozadini dohvaća podatke.
// Dok je U_OBRADI, svake 3 s pitamo poslužitelj za stanje (najviše 40 puta).
// Zahtjev mogu poslati samo prijavljeni korisnici, ostalima nudimo prijavu.

import { useEffect, useState } from "react";
import { useAuth } from "wasp/client/auth";
import {
  dodajIzvodjaca,
  dohvatiStanjeZahtjeva,
  pretraziMusicBrainz,
} from "wasp/client/operations";
import { Link } from "wasp/client/router";
import { StanjeZahtjeva } from "./StanjeZahtjeva";

type Kandidat = Awaited<ReturnType<typeof pretraziMusicBrainz>>[number];
type Stanje = "U_OBRADI" | "DOHVACEN" | "NEUSPJELO";

// Poruke servera su na hrvatskom, a sučelje je na engleskom pa prikazujemo vlastite poruke prema statusu. Bez statusa (isteklo vrijeme, nema veze) vrijedi opća poruka.
function poruka(e: unknown): string {
  const status = (e as { statusCode?: number } | null)?.statusCode;
  if (status === 401) return "Log in to request an artist.";
  if (status === 403) return "Your account can't send artist requests.";
  if (status === 400) return "That request wasn’t valid. Try searching again.";
  if (status === 502 || status === 503) {
    return "MusicBrainz is busy or unavailable. Try again in a moment.";
  }
  return "The server is taking too long to respond. Please try again.";
}

export function ZatraziIzvodjaca({ pojam }: { pojam: string }) {
  const { data: korisnik } = useAuth();
  const [kandidati, setKandidati] = useState<Kandidat[] | null>(null);
  const [trazi, setTrazi] = useState(false);
  const [greska, setGreska] = useState("");

  async function potrazi() {
    setTrazi(true);
    setGreska("");
    try {
      setKandidati(await pretraziMusicBrainz({ ime: pojam }));
    } catch (e) {
      setGreska(poruka(e));
    } finally {
      setTrazi(false);
    }
  }

  if (!korisnik) {
    return (
      <p className="text-tekst-druga mt-3 text-sm">
        Can’t find the artist?{" "}
        <Link to="/login" className="text-akcent font-semibold underline">
          Log in
        </Link>{" "}
        to request it.
      </p>
    );
  }

  return (
    <div className="mt-3 flex flex-col gap-3">
      {kandidati === null && (
        <>
          <p className="text-tekst-druga text-sm">
            Can’t find the artist? We can look it up on MusicBrainz and add it.
          </p>
          <div>
            <button
              type="button"
              onClick={potrazi}
              disabled={trazi}
              className="gumb-akcent"
            >
              {trazi ? "Searching…" : "Request an artist"}
            </button>
          </div>
        </>
      )}
      {kandidati !== null && kandidati.length === 0 && (
        <p className="text-tekst-druga text-sm">
          MusicBrainz found nothing for “{pojam}”.
        </p>
      )}
      {kandidati !== null && kandidati.length > 0 && (
        <ul className="border-rubovi-1 divide-rubovi-2 divide-y rounded-lg border">
          {kandidati.map((k) => (
            <KandidatRed key={k.mbid} kandidat={k} />
          ))}
        </ul>
      )}
      {greska && (
        <p role="alert" className="text-status-crveni text-sm">
          {greska}
        </p>
      )}
    </div>
  );
}

function KandidatRed({ kandidat }: { kandidat: Kandidat }) {
  const { mbid } = kandidat;
  const [stanje, setStanje] = useState<Stanje | null>(null);
  const [salje, setSalje] = useState(false);
  const [greska, setGreska] = useState("");
  const [predugo, setPredugo] = useState(false);

  async function zatrazi() {
    setSalje(true);
    setGreska("");
    setPredugo(false);
    try {
      const rezultat = await dodajIzvodjaca({ mbid });
      setStanje(rezultat.stanjeDohvata);
    } catch (e) {
      setGreska(poruka(e));
    } finally {
      setSalje(false);
    }
  }

  // Dok je U_OBRADI, svake 3 s pitamo za stanje (query pozivamo izravno, bez predmemorije)
  useEffect(() => {
    if (stanje !== "U_OBRADI") return;
    let prekinuto = false;
    let pokusaja = 0;
    const id = setInterval(async () => {
      if (++pokusaja > 40) {
        clearInterval(id);
        if (!prekinuto) setPredugo(true);
        return;
      }
      try {
        const rez = await dohvatiStanjeZahtjeva({ mbid });
        if (!prekinuto && rez && rez.stanjeDohvata !== "U_OBRADI") {
          setStanje(rez.stanjeDohvata);
        }
      } catch {
        // pokušat ćemo opet za 3 s
      }
    }, 3000);
    return () => {
      prekinuto = true;
      clearInterval(id);
    };
  }, [stanje, mbid]);

  const podatci = [kandidat.drzava, kandidat.opis].filter(Boolean).join(" · ");

  return (
    <li className="flex flex-col gap-2 px-3.5 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span className="font-semibold">{kandidat.naziv}</span>
          {podatci && (
            <span className="text-tekst-druga text-[13px]">{podatci}</span>
          )}
        </div>
        {stanje === null && (
          <button
            type="button"
            onClick={zatrazi}
            disabled={salje}
            className="gumb-akcent"
          >
            {salje ? "Adding…" : "Add"}
          </button>
        )}
      </div>
      {stanje !== null && (
        <StanjeZahtjeva
          stanje={stanje}
          mbid={mbid}
          onPonovi={zatrazi}
          saljeSe={salje}
          predugo={predugo}
        />
      )}
      {greska && (
        <p role="alert" className="text-status-crveni text-sm">
          {greska}
        </p>
      )}
    </li>
  );
}
