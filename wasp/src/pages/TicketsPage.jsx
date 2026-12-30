// STRANICA: TicketsPage

/*
    Stranica "My tickets" (ruta /tickets, definirana u main.wasp.ts).
    Prikazuje prijave prijavljenog korisnika na koncerte (F-024, F-025).
    Podatke dohvaća query dohvatiMojePrijave (useQuery).
    Ljuska (Navbar s naslovom "My tickets", Sidebar, BottomTabs) je u App.tsx.
*/

import { useQuery, dohvatiMojePrijave } from "wasp/client/operations";

// Datum kao "Fri 20 Nov"
function datumTekst(datumVrijeme) {
  return new Date(datumVrijeme)
    .toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Europe/Zagreb",
    })
    .replace(",", "");
}

// Vrijeme kao "20:00"
function vrijemeTekst(datumVrijeme) {
  return new Date(datumVrijeme).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Zagreb",
  });
}

// Tekst i boje oznake stanja. Otkazan koncert ima prednost pred stanjem prijave
function oznaka(prijava) {
  if (prijava.koncert.stanje === "OTKAZAN") {
    return {
      tekst: "concert cancelled",
      boje: "bg-status-crveni-pozadina text-status-crveni",
    };
  }
  switch (prijava.stanje) {
    case "DOSAO":
      return {
        tekst: "attended",
        boje: "bg-status-zeleni-pozadina text-status-zeleni",
      };
    case "NIJE_DOSAO":
      return {
        tekst: "no-show",
        boje: "bg-status-sivi-pozadina text-status-sivi",
      };
    case "OTKAZAN":
      return {
        tekst: "cancelled",
        boje: "bg-status-sivi-pozadina text-status-sivi",
      };
    default:
      return {
        tekst: "registered",
        boje: "bg-status-zeleni-pozadina text-status-zeleni",
      };
  }
}

// Jedna kartica prijave
function KarticaPrijave({ prijava }) {
  const { koncert } = prijava;
  const naslov = koncert.izvodjaci.map((i) => i.nazIzvodjaca).join(" + ");
  const mjesto = `${koncert.mjesto?.nazMjestoKoncerta}, ${koncert.mjesto?.mjesto?.nazMjesto}`;
  const stanje = oznaka(prijava);

  return (
    <li className="border-rubovi-1 bg-bijela flex items-center gap-3 rounded-xl border p-2.5">
      {/* Slika izvođača */}
      <div className="bg-akcent-mekani h-12 w-12 shrink-0 rounded-lg" />

      <div className="min-w-0 flex-1">
        <p className="text-tekst-prva truncate text-[15px] font-semibold">
          {naslov}
        </p>
        <p className="text-tekst-druga truncate text-sm">
          {datumTekst(koncert.datumVrijeme)} ·{" "}
          {vrijemeTekst(koncert.datumVrijeme)} · {mjesto}
        </p>
        <span
          className={`${stanje.boje} mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold`}
        >
          {stanje.tekst}
        </span>
      </div>
    </li>
  );
}

export function TicketsPage() {
  const { data: prijave, isLoading, error } = useQuery(dohvatiMojePrijave);

  if (isLoading) {
    return (
      <p className="text-tekst-druga desktop:p-6 p-4">Loading tickets...</p>
    );
  }

  if (error?.statusCode === 401) {
    return (
      <p className="text-tekst-druga desktop:p-6 p-4">
        Sign in to see your tickets.
      </p>
    );
  }

  if (error || !prijave) {
    return (
      <p className="text-tekst-druga desktop:p-6 p-4">
        Something went wrong. Please try again.
      </p>
    );
  }

  return (
    <div className="desktop:p-6 p-4">
      <ul className="desktop:grid-cols-2 grid grid-cols-1 gap-3">
        {prijave.map((p) => (
          <KarticaPrijave key={p.sifPrijavaNa} prijava={p} />
        ))}
      </ul>
    </div>
  );
}

export default TicketsPage;
