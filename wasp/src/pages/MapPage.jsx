// KOMPONENTA: MapPage

/*
    Stranica s kartom mjesta održavanja (dizajn 1.2).
    Zasad samo kostur: prazno mjesto za kartu i popis.
    Ljuska (Sidebar, Navbar s naslovom "Map", tabovi) je u App.tsx.
*/

import { useState } from "react";
import { dohvatiKartu, useQuery } from "wasp/client/operations";
import { Link } from "wasp/client/router";
import { Karta } from "../karta/Karta";

const FORMAT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function MapPage() {
  const { data: mjesta, isLoading, error } = useQuery(dohvatiKartu);
  const [odabranoId, setOdabranoId] = useState(null);
  const [nedostupna, setNedostupna] = useState(false);

  if (isLoading) return <p className="text-tekst-druga p-4">Loading…</p>;
  if (error || !mjesta)
    return <p className="text-tekst-druga p-4">Could not load venues.</p>;
  if (mjesta.length === 0)
    return <p className="text-tekst-druga p-4">No venues yet.</p>;

  const naKarti = mjesta.filter((m) => m.position !== null);
  const brojKoncerata = mjesta.reduce(
    (zbroj, m) => zbroj + m.concerts.length,
    0,
  );

  return (
    <div className="desktop:grid-cols-2 desktop:px-8 desktop:py-6 grid grid-cols-1 items-start gap-4 p-4">
      {nedostupna || naKarti.length === 0 ? (
        <p className="border-rubovi-1 bg-bijela rounded-xl border p-4 text-sm">
          The map is not available right now. You can still browse the venues.
        </p>
      ) : (
        <Karta
          mjesta={naKarti}
          odabranoId={odabranoId}
          onOdaberi={setOdabranoId}
          onNedostupna={() => setNedostupna(true)}
        />
      )}

      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-tekst-druga text-sm">
          {mjesta.length} venues · {brojKoncerata} upcoming concerts
        </p>
        <ul className="flex flex-col gap-2">
          {mjesta.map((m) => (
            <li
              key={m.id}
              className={`border-rubovi-1 rounded-xl border p-3 ${m.id === odabranoId ? "bg-akcent-mekani" : "bg-bijela"}`}
            >
              <button
                type="button"
                onClick={() => setOdabranoId(m.id)}
                className="w-full text-left"
              >
                <span className="block font-semibold">{m.name}</span>
                <span className="text-tekst-druga block text-sm">
                  {m.address}, {m.city}
                </span>
              </button>
              {m.concerts[0] ? (
                <Link
                  to="/concerts/:id"
                  params={{ id: m.concerts[0].id }}
                  className="text-akcent mt-1 block text-sm font-semibold"
                >
                  {FORMAT.format(m.concerts[0].startsAt)} ·{" "}
                  {m.concerts[0].title}
                </Link>
              ) : (
                <span className="text-tekst-treća text-sm">
                  Nothing announced
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default MapPage;
