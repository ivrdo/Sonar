// Prikazuje stanje zahtjeva za novog izvođača. Podatke dobiva izvana:
// - stanje: "U_OBRADI" | "DOHVACEN" | "NEUSPJELO" (stanjeDohvata iz baze)
// - mbid: za poveznicu na stranicu izvođača kad je dohvat gotov
// - onPonovi: neobavezno, klik na "Try again" kad dohvat nije uspio
// - saljeSe: neobavezno, true dok se ponovni zahtjev šalje

import { Link } from "wasp/client/router";

type StanjeZahtjevaProps = {
  stanje: "U_OBRADI" | "DOHVACEN" | "NEUSPJELO";
  mbid: string;
  onPonovi?: () => void;
  saljeSe?: boolean;
};

const GUMB =
  "h-9 rounded-lg bg-akcent px-4 text-sm font-semibold text-bijela hover:bg-akcent-jaki focus-visible:ring-2 focus-visible:ring-akcent disabled:cursor-not-allowed disabled:bg-rubovi-2 disabled:text-tekst-druga";

export function StanjeZahtjeva({
  stanje,
  mbid,
  onPonovi,
  saljeSe,
}: StanjeZahtjevaProps) {
  if (stanje === "U_OBRADI") {
    return (
      <p role="status" className="text-tekst-druga text-sm">
        Fetching albums, songs and tags… this can take up to a minute.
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
          className={GUMB}
        >
          {saljeSe ? "Sending…" : "Try again"}
        </button>
      )}
    </div>
  );
}
