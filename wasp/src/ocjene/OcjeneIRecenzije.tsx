// KOMPONENTA: OcjeneIRecenzije (dizajn 3.3, 4.1 i 4.2; F-012, F-013)
/*
    Cijeli dio "Ratings & reviews": prosjek, raspodjela, moja ocjena, obrazac za
    recenziju i popis recenzija. Ista je za izvođača, album i pjesmu.

    Ugradnja: <OcjeneIRecenzije key={x.sifStavka} sifStavka={x.sifStavka} />
    (key: pri prelasku na drugu stavku obrazac kreće ispočetka)

    Neprijavljeni korisnik sve vidi, a umjesto ocjenjivanja dobiva poveznicu na prijavu.
*/
import { useState, type FormEvent } from "react";
import { useAuth } from "wasp/client/auth";
import {
  dohvatiOcjene,
  dohvatiRecenzije,
  objaviRecenziju,
  obrisiOcjenu,
  obrisiRecenziju,
  spremiOcjenu,
  useQuery,
} from "wasp/client/operations";
import { Link } from "wasp/client/router";
import { PrijaviSadrzaj } from "../moderacija/PrijaviSadrzaj";
import type { RecenzijaStavke } from "./operations";
import { porukaGreske } from "./poruke";
import { NAJVECA_DULJINA_RECENZIJE } from "./pravila";
import { OdabirOcjene, Zvjezdice } from "./Zvjezdice";

const PO_STRANICI = 10;

const GUMB =
  "focus-visible:ring-akcent h-10 rounded-lg px-4 text-sm font-semibold transition focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50";
const GLAVNI = `${GUMB} bg-akcent text-bijela hover:bg-akcent-jaki`;
const SPOREDNI = `${GUMB} border-akcent bg-bijela text-akcent hover:bg-akcent-blijedi border`;
const TIHI =
  "focus-visible:ring-akcent block rounded text-sm hover:underline focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50";

export function OcjeneIRecenzije({ sifStavka }: { sifStavka: number }) {
  const { data: user, isLoading: provjeraPrijave } = useAuth();
  const [koliko, setKoliko] = useState(PO_STRANICI);
  const ocjene = useQuery(dohvatiOcjene, { sifStavka });
  // keepPreviousData: "Show more" ne smije na trenutak isprazniti popis
  const recenzije = useQuery(
    dohvatiRecenzije,
    { sifStavka, koliko },
    { keepPreviousData: true },
  );

  const [pisem, setPisem] = useState(false); // je li obrazac otvoren
  const [saljeSe, setSaljeSe] = useState(false);
  const [greska, setGreska] = useState("");

  // ocjena null briše moju ocjenu
  async function ocijeni(ocjena: number | null) {
    setGreska("");
    setSaljeSe(true);
    try {
      if (ocjena === null) await obrisiOcjenu({ sifStavka });
      else await spremiOcjenu({ sifStavka, ocjena });
    } catch (e) {
      setGreska(porukaGreske(e));
    }
    setSaljeSe(false);
  }

  return (
    <section>
      <h2 className="text-tekst-prva desktop:mb-2 desktop:text-xs mb-3 text-lg font-bold">
        Ratings &amp; reviews
      </h2>

      {(ocjene.isLoading || recenzije.isLoading) && (
        <p className="text-tekst-druga text-sm">Loading…</p>
      )}
      {(ocjene.error || recenzije.error) && (
        <p className="text-status-crveni text-sm">
          Could not load ratings and reviews.
        </p>
      )}

      {ocjene.data && recenzije.data && (
        <div className="space-y-3">
          <div className="border-rubovi-1 bg-bijela flex flex-wrap items-center gap-6 rounded-xl border p-4">
            <Prosjek prosjek={ocjene.data.prosjek} broj={ocjene.data.broj} />
            <Raspodjela
              raspodjela={ocjene.data.raspodjela}
              broj={ocjene.data.broj}
            />

            {!provjeraPrijave && !user && (
              <Link
                to="/login"
                className="text-akcent text-sm font-semibold hover:underline"
              >
                Sign in to rate and review
              </Link>
            )}
            {user && (
              <div className="space-y-1">
                <p className="text-tekst-druga text-sm">Your rating</p>
                <OdabirOcjene
                  ocjena={ocjene.data.mojaOcjena}
                  onemoguceno={saljeSe}
                  onOdabir={ocijeni}
                />
                {ocjene.data.mojaOcjena !== null && (
                  <button
                    type="button"
                    disabled={saljeSe}
                    onClick={() => ocijeni(null)}
                    className={`${TIHI} text-tekst-druga`}
                  >
                    Remove rating
                  </button>
                )}
                {greska && (
                  <p role="alert" className="text-status-crveni text-sm">
                    {greska}
                  </p>
                )}
                {!pisem && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPisem(true)}
                      className={SPOREDNI}
                    >
                      {recenzije.data.mojTekst === null
                        ? "Write a review"
                        : "Edit your review"}
                    </button>
                    {recenzije.data.mojTekst !== null && (
                      <BrisanjeRecenzije sifStavka={sifStavka} />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {user && pisem && (
            <ObrazacRecenzije
              sifStavka={sifStavka}
              pocetniTekst={recenzije.data.mojTekst ?? ""}
              onZatvori={() => setPisem(false)}
            />
          )}

          <PopisRecenzija recenzije={recenzije.data.recenzije} />

          {recenzije.data.recenzije.length < recenzije.data.ukupno &&
            recenzije.data.recenzije.length >= koliko && (
              <button
                type="button"
                onClick={() => setKoliko(koliko + PO_STRANICI)}
                className={SPOREDNI}
              >
                Show more
              </button>
            )}
        </div>
      )}
    </section>
  );
}

function Prosjek({ prosjek, broj }: { prosjek: number | null; broj: number }) {
  if (prosjek === null) {
    return <p className="text-tekst-druga text-sm">No ratings yet.</p>;
  }
  return (
    <div>
      <p className="text-tekst-prva text-3xl font-bold">{prosjek.toFixed(1)}</p>
      <Zvjezdice ocjena={Math.round(prosjek)} />
      <p className="text-tekst-druga text-xs">
        {broj} {broj === 1 ? "rating" : "ratings"}
      </p>
    </div>
  );
}

// Pet redova, od ocjene 5 prema 1; duljina trake je udio te ocjene
function Raspodjela({
  raspodjela,
  broj,
}: {
  raspodjela: number[];
  broj: number;
}) {
  if (broj === 0) return null;
  return (
    <ul className="min-w-40 flex-1 space-y-1">
      {[5, 4, 3, 2, 1].map((n) => (
        <li key={n} className="flex items-center gap-2 text-xs">
          <span aria-hidden="true" className="text-tekst-druga w-2">
            {n}
          </span>
          <span className="sr-only">
            {n} stars: {raspodjela[n - 1]}
          </span>
          <span className="bg-rubovi-2 h-1.5 flex-1 overflow-hidden rounded-full">
            <span
              className="bg-akcent block h-full"
              style={{ width: `${(raspodjela[n - 1] / broj) * 100}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

// Gumb "Delete review". Brisanje je trajno, pa prvo traži potvrdu.
function BrisanjeRecenzije({ sifStavka }: { sifStavka: number }) {
  const [potvrda, setPotvrda] = useState(false); // čeka li se potvrda
  const [saljeSe, setSaljeSe] = useState(false);
  const [greska, setGreska] = useState("");

  async function obrisi() {
    setGreska("");
    setSaljeSe(true);
    try {
      await obrisiRecenziju({ sifStavka });
    } catch (e) {
      setGreska(porukaGreske(e));
    }
    setSaljeSe(false);
    setPotvrda(false);
  }

  return (
    <>
      {potvrda ? (
        <span className="flex items-center gap-3 text-sm">
          Delete your review?
          <button
            type="button"
            disabled={saljeSe}
            onClick={obrisi}
            className={`${TIHI} text-status-crveni font-semibold`}
          >
            Yes, delete
          </button>
          <button
            type="button"
            disabled={saljeSe}
            onClick={() => setPotvrda(false)}
            className={`${TIHI} text-tekst-druga`}
          >
            Keep it
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setPotvrda(true)}
          className={`${TIHI} text-tekst-druga`}
        >
          Delete review
        </button>
      )}
      {greska && (
        <p role="alert" className="text-status-crveni text-sm">
          {greska}
        </p>
      )}
    </>
  );
}

type ObrazacRecenzijeProps = {
  sifStavka: number;
  pocetniTekst: string; // prazan za novu recenziju
  onZatvori: () => void;
};

function ObrazacRecenzije({
  sifStavka,
  pocetniTekst,
  onZatvori,
}: ObrazacRecenzijeProps) {
  const [tekst, setTekst] = useState(pocetniTekst);
  const [saljeSe, setSaljeSe] = useState(false);
  const [greska, setGreska] = useState("");

  async function posalji(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); // inače bi preglednik ponovno učitao stranicu
    if (tekst.trim() === "") {
      setGreska("A review can't be empty. You can also just leave a rating.");
      return;
    }
    setGreska("");
    setSaljeSe(true);
    try {
      await objaviRecenziju({ sifStavka, tekst });
      onZatvori();
    } catch (iznimka) {
      setGreska(porukaGreske(iznimka));
      setSaljeSe(false);
    }
  }

  return (
    <form
      onSubmit={posalji}
      className="border-rubovi-1 bg-bijela space-y-3 rounded-xl border p-4"
    >
      <label className="text-tekst-prva block text-sm font-semibold">
        Your review
        <textarea
          value={tekst}
          onChange={(e) => setTekst(e.target.value)}
          maxLength={NAJVECA_DULJINA_RECENZIJE}
          rows={5}
          className="border-input-polja focus:ring-akcent mt-1 block w-full rounded-lg border p-3 text-[15px] font-normal focus:ring-2 focus:outline-none"
        />
      </label>
      <p className="text-tekst-druga text-xs">
        Shown with your name to everyone · {tekst.length} /{" "}
        {NAJVECA_DULJINA_RECENZIJE}
      </p>
      {greska && (
        <p role="alert" className="text-status-crveni text-sm">
          {greska}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={saljeSe} className={GLAVNI}>
          Publish review
        </button>
        <button type="button" onClick={onZatvori} className={SPOREDNI}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function PopisRecenzija({ recenzije }: { recenzije: RecenzijaStavke[] }) {
  if (recenzije.length === 0) {
    return <p className="text-tekst-druga text-sm">No reviews yet.</p>;
  }
  return (
    <ul className="divide-rubovi-2 border-rubovi-1 bg-bijela divide-y rounded-xl border">
      {recenzije.map((r) => (
        <li key={r.sifRecenzija} className="space-y-1 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-tekst-prva text-sm font-bold">
              {r.autor}
              {r.moja && " (you)"}
            </span>
            {r.ocjena !== null && <Zvjezdice ocjena={r.ocjena} />}
            <span className="text-tekst-druga text-xs">
              {datumTekst(r.datum)}
            </span>
          </div>
          {/* pre-wrap čuva nove retke, break-words lomi preduge riječi */}
          <p className="text-tekst-prva text-[15px] break-words whitespace-pre-wrap">
            {r.tekst}
          </p>
          {/* Vlastita recenzija ne može se prijaviti; neprijavljenom se gumb sam skriva */}
          {!r.moja && <PrijaviSadrzaj sifRecenzija={r.sifRecenzija} />}
        </li>
      ))}
    </ul>
  );
}

// "27 Dec 2026"
function datumTekst(datum: Date): string {
  return datum.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Zagreb",
  });
}
