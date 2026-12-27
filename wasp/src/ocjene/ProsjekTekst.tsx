// KOMPONENTA: ProsjekTekst, kratki redak "4.6 ★ · 128 ratings" za kartice na vrhu stranica
import type { OcjeneStavke } from "./operations";

export function ProsjekTekst({ ocjene }: { ocjene?: OcjeneStavke }) {
  if (!ocjene) return null; // još se učitava
  if (ocjene.prosjek === null) return <>No ratings yet</>;
  return (
    <>
      {ocjene.prosjek.toFixed(1)} ★ · {ocjene.broj}{" "}
      {ocjene.broj === 1 ? "rating" : "ratings"}
    </>
  );
}
