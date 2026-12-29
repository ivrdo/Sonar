// KOMPONENTA: Izbor
// Pretraga i popis pilula od kojih se može odabrati više njih (žanrovi i izvođači u onboardingu)
import { porukaGreske } from "./poruke";
import { NAJVISE_ODABIRA } from "./pravila";
import { POLJE } from "./polja";

export type Stavka<Id> = { id: Id; naziv: string };

type Props<Id> = {
  oznakaPretrage: string;
  pojam: string;
  onPojam: (pojam: string) => void;
  ponudeno: Stavka<Id>[] | undefined; // undefined dok se učitava
  greska: unknown;
  odabrano: Stavka<Id>[];
  onPromjena: (odabrano: Stavka<Id>[]) => void;
};

export function Izbor<Id extends string | number>({
  oznakaPretrage,
  pojam,
  onPojam,
  ponudeno,
  greska,
  odabrano,
  onPromjena,
}: Props<Id>) {
  const jeOdabrano = (s: Stavka<Id>) => odabrano.some((o) => o.id === s.id);
  const puno = odabrano.length >= NAJVISE_ODABIRA;
  // Odabrano ostaje vidljivo i kad ga trenutačna pretraga ne vraća
  const prikazano = [
    ...odabrano.filter((o) => !ponudeno?.some((p) => p.id === o.id)),
    ...(ponudeno ?? []),
  ];

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        aria-label={oznakaPretrage}
        placeholder={oznakaPretrage}
        maxLength={100}
        value={pojam}
        onChange={(e) => onPojam(e.target.value)}
        className={POLJE}
      />

      {greska ? (
        <p role="alert" className="text-status-crveni">
          {porukaGreske(greska)}
        </p>
      ) : (
        !ponudeno && <p className="text-tekst-druga">Loading…</p>
      )}
      {puno && (
        <p className="text-tekst-druga text-sm">
          You can pick up to {NAJVISE_ODABIRA}.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {prikazano.map((s) => {
          const odabrana = jeOdabrano(s);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={odabrana}
              disabled={puno && !odabrana}
              onClick={() =>
                onPromjena(
                  odabrana
                    ? odabrano.filter((o) => o.id !== s.id)
                    : [...odabrano, s],
                )
              }
              className={`focus-visible:ring-akcent max-w-full rounded-full border px-4 py-2 text-left text-sm font-medium break-words transition focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50 ${
                odabrana
                  ? "border-akcent bg-akcent text-bijela"
                  : "border-rubovi-1 bg-bijela hover:border-akcent"
              }`}
            >
              {odabrana && <span aria-hidden="true">✓ </span>}
              {s.naziv}
            </button>
          );
        })}
      </div>
      {ponudeno?.length === 0 && (
        <p className="text-tekst-druga">No matches in the catalog.</p>
      )}
    </div>
  );
}
