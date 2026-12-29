// ONBOARDING (F-004): tri koraka pri prvoj prijavi, žanrovi, izvođači i postavke (F-003)
/*
    Odabir se drži u stanju stranice i šalje odjednom, na kraju ili na "Skip setup".
    Kad ga poslužitelj spremi, Wasp osvježi podatke o prijavi i stranica vodi na početnu.
*/
import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router";
import { useAuth } from "wasp/client/auth";
import {
  dohvatiIzvodjaceZaOdabir,
  dohvatiZanrove,
  useQuery,
  zavrsiOnboarding,
} from "wasp/client/operations";
import { Izbor, type Stavka } from "./Izbor";
import { KARTICA, PoljaObavijesti, PoljeGrad } from "./polja";
import { porukaGreske } from "./poruke";
import { procitajPostavke, type UnosPostavki } from "./pravila";

const KORACI = [
  {
    naziv: "Genres",
    naslov: "What do you listen to?",
    opis: "Pick a few genres. They are only a starting point for your recommendations.",
  },
  {
    naziv: "Artists",
    naslov: "Pick a few artists",
    opis: "Search for anyone, or start with these.",
  },
  {
    naziv: "Location",
    naslov: "Where do you go to concerts?",
    opis: "We use your city to find concerts near you. You can change this on your profile.",
  },
];

export function OnboardingPage() {
  const { data: user } = useAuth();
  const [korak, setKorak] = useState(0);
  const [zanrovi, setZanrovi] = useState<Stavka<number>[]>([]);
  const [izvodjaci, setIzvodjaci] = useState<Stavka<string>[]>([]);
  const [postavke, setPostavke] = useState<UnosPostavki>({
    sifMjesto: null,
    maxUdaljenostKm: 50,
    postavkeObavijesti: procitajPostavke({}),
  });
  const [greska, setGreska] = useState<string | null>(null);
  const [sprema, setSprema] = useState(false);

  // Nakon promjene koraka fokus ide na naslov, da i čitač ekrana objavi novi korak
  const naslov = useRef<HTMLHeadingElement>(null);
  const prikazaniKorak = useRef(korak);
  useEffect(() => {
    if (prikazaniKorak.current === korak) return;
    prikazaniKorak.current = korak;
    window.scrollTo(0, 0);
    naslov.current?.focus();
  }, [korak]);

  if (user?.onboardingZavrsen) return <Navigate to="/" replace />;

  async function zavrsi() {
    setGreska(null);
    setSprema(true);
    try {
      await zavrsiOnboarding({
        ...postavke,
        sifOznake: zanrovi.map((z) => z.id),
        mbidovi: izvodjaci.map((i) => i.id),
      });
      // Gumbi ostaju onemogućeni dok se podaci o prijavi ne osvježe
    } catch (iznimka) {
      setGreska(porukaGreske(iznimka));
      setSprema(false);
    }
  }

  const { naziv, naslov: tekstNaslova, opis } = KORACI[korak];
  const zadnji = korak === KORACI.length - 1;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-4 pb-0">
      <div className="flex items-center justify-between">
        <span className="text-akcent text-xl font-bold tracking-tight">
          Sonar
        </span>
        <button
          type="button"
          onClick={zavrsi}
          disabled={sprema}
          className="text-tekst-druga focus-visible:ring-akcent rounded-lg px-3 py-1.5 text-sm font-semibold hover:underline focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
        >
          Skip setup
        </button>
      </div>

      <div>
        <p className="text-tekst-druga mb-2 text-sm">
          Step {korak + 1} of {KORACI.length} · {naziv}
        </p>
        <div aria-hidden="true" className="bg-rubovi-2 h-1.5 rounded-full">
          <div
            className="bg-akcent h-full rounded-full transition-all"
            style={{ width: `${((korak + 1) / KORACI.length) * 100}%` }}
          />
        </div>
      </div>

      <div>
        <h1
          ref={naslov}
          tabIndex={-1}
          className="text-2xl font-bold tracking-tight outline-none"
        >
          {tekstNaslova}
        </h1>
        <p className="text-tekst-druga mt-1">{opis}</p>
      </div>

      {korak === 0 && (
        <KorakZanrovi odabrano={zanrovi} onPromjena={setZanrovi} />
      )}
      {korak === 1 && (
        <KorakIzvodjaci
          sifOznake={zanrovi.map((z) => z.id)}
          odabrano={izvodjaci}
          onPromjena={setIzvodjaci}
        />
      )}
      {korak === 2 && (
        <section className={KARTICA}>
          <PoljeGrad
            sifMjesto={postavke.sifMjesto}
            onPromjena={(p) => setPostavke((prije) => ({ ...prije, ...p }))}
          />
          <PoljaObavijesti
            postavke={postavke.postavkeObavijesti}
            maxUdaljenostKm={postavke.maxUdaljenostKm}
            onPromjena={(p) => setPostavke((prije) => ({ ...prije, ...p }))}
          />
        </section>
      )}

      {greska && (
        <p role="alert" className="text-status-crveni">
          {greska}
        </p>
      )}

      {/* Uvijek pri dnu ekrana, da se do gumba ne mora listati cijeli popis */}
      <div className="border-rubovi-2 bg-pozadinska sticky bottom-0 mt-auto flex items-center justify-between gap-3 border-t py-4">
        <p role="status" className="text-tekst-druga text-sm">
          {korak === 0 && `${zanrovi.length} selected`}
          {korak === 1 && `${izvodjaci.length} selected`}
        </p>
        <div className="flex gap-3">
          {korak > 0 && (
            <button
              type="button"
              onClick={() => setKorak(korak - 1)}
              disabled={sprema}
              className="border-rubovi-1 bg-bijela hover:bg-pozadinska focus-visible:ring-akcent h-9 rounded-lg border px-4 text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={zadnji ? zavrsi : () => setKorak(korak + 1)}
            disabled={sprema}
            className="gumb-akcent"
          >
            {sprema ? "Saving…" : zadnji ? "Start exploring" : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}

function KorakZanrovi({
  odabrano,
  onPromjena,
}: {
  odabrano: Stavka<number>[];
  onPromjena: (odabrano: Stavka<number>[]) => void;
}) {
  const [pojam, setPojam] = useState("");
  const upit = useQuery(
    dohvatiZanrove,
    { pojam: useOdgodeno(pojam) },
    { keepPreviousData: true },
  );
  return (
    <Izbor
      oznakaPretrage="Search genres"
      pojam={pojam}
      onPojam={setPojam}
      ponudeno={upit.data?.map((z) => ({
        id: z.sifOznaka,
        naziv: z.nazOznaka,
      }))}
      greska={upit.error}
      odabrano={odabrano}
      onPromjena={onPromjena}
    />
  );
}

function KorakIzvodjaci({
  sifOznake,
  odabrano,
  onPromjena,
}: {
  sifOznake: number[];
  odabrano: Stavka<string>[];
  onPromjena: (odabrano: Stavka<string>[]) => void;
}) {
  const [pojam, setPojam] = useState("");
  const upit = useQuery(
    dohvatiIzvodjaceZaOdabir,
    { pojam: useOdgodeno(pojam), sifOznake },
    { keepPreviousData: true },
  );
  return (
    <Izbor
      oznakaPretrage="Search artists"
      pojam={pojam}
      onPojam={setPojam}
      ponudeno={upit.data?.map((i) => ({ id: i.mbid, naziv: i.nazIzvodjaca }))}
      greska={upit.error}
      odabrano={odabrano}
      onPromjena={onPromjena}
    />
  );
}

// Vraća vrijednost tek kad se prestane mijenjati, da se ne šalje upit za svako slovo
function useOdgodeno(vrijednost: string): string {
  const [odgodeno, setOdgodeno] = useState(vrijednost);
  useEffect(() => {
    const t = setTimeout(() => setOdgodeno(vrijednost), 250);
    return () => clearTimeout(t);
  }, [vrijednost]);
  return odgodeno;
}
