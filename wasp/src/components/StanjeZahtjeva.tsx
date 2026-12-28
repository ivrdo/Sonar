// Prikazuje stanje zahtjeva za novog izvođača. Podatke dobiva izvana:
// - stanje: "U_OBRADI" | "DOHVACEN" | "NEUSPJELO" (stanjeDohvata iz baze)
// - mbid: za poveznicu na stranicu izvođača kad je dohvat gotov
// - onPonovi: neobavezno, klik na "Try again" kad dohvat nije uspio
// - saljeSe: neobavezno, true dok se ponovni zahtjev šalje
// - predugo: neobavezno, true kad je ispitivanje stanja stalo, a dohvat još traje

import { Link } from "wasp/client/router";

type StanjeZahtjevaProps = {
  stanje: "U_OBRADI" | "DOHVACEN" | "NEUSPJELO";
  mbid: string;
  onPonovi?: () => void;
  saljeSe?: boolean;
  predugo?: boolean;
};

export function StanjeZahtjeva({
  stanje,
  mbid,
  onPonovi,
  saljeSe,
  predugo,
}: StanjeZahtjevaProps) {
  if (stanje === "U_OBRADI") {
    return (
      <p role="status" className="text-tekst-druga text-sm">
        {predugo
          ? "This is taking longer than usual. Search for the artist again in a few minutes to check whether it has been added."
          : "Fetching albums, songs and tags… this can take up to a minute."}
      </p>
    );
  }
  if (stanje === "DOHVACEN") {
    return (
      <p role="status" className="text-sm">
        Added to the catalogue.{" "}
        <Link
          to="/artists/:id"
          params={{ id: mbid }}
          className="text-akcent font-semibold underline"
        >
          Open artist
        </Link>
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <p role="alert" className="text-status-crveni text-sm">
        Fetching failed. You can try again.
      </p>
      {onPonovi && (
        <button
          type="button"
          onClick={onPonovi}
          disabled={saljeSe}
          className="gumb-akcent"
        >
          {saljeSe ? "Sending…" : "Try again"}
        </button>
      )}
    </div>
  );
}
