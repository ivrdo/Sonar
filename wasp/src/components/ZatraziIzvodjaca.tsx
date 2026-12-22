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

const GUMB =
  "h-9 rounded-lg bg-akcent px-4 text-sm font-semibold text-bijela hover:bg-akcent-jaki focus-visible:ring-2 focus-visible:ring-akcent disabled:cursor-not-allowed disabled:bg-rubovi-2 disabled:text-tekst-druga";

function poruka(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Try again.";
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
              className={GUMB}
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

  async function zatrazi() {
    setSalje(true);
    setGreska("");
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
            className={GUMB}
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
