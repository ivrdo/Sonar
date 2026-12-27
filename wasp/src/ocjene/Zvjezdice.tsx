// KOMPONENTE: Zvjezdice (prikaz ocjene) i OdabirOcjene (pet gumba za ocjenjivanje)

const OCJENE = [1, 2, 3, 4, 5];

export function Zvjezdice({ ocjena }: { ocjena: number }) {
  return (
    <span
      role="img"
      aria-label={`${ocjena} out of 5 stars`}
      className="text-sm whitespace-nowrap"
    >
      {OCJENE.map((n) => (
        <span key={n} className={n <= ocjena ? "text-akcent" : "text-rubovi-1"}>
          ★
        </span>
      ))}
    </span>
  );
}

type OdabirOcjeneProps = {
  ocjena: number | null; // moja trenutna ocjena
  onemoguceno: boolean;
  onOdabir: (ocjena: number) => void;
};

export function OdabirOcjene({
  ocjena,
  onemoguceno,
  onOdabir,
}: OdabirOcjeneProps) {
  return (
    <div role="group" aria-label="Your rating" className="flex">
      {OCJENE.map((n) => (
        <button
          key={n}
          type="button"
          disabled={onemoguceno}
          aria-label={`Rate ${n} out of 5`}
          aria-pressed={ocjena === n}
          onClick={() => onOdabir(n)}
          className={`hover:text-akcent-jaki focus-visible:ring-akcent h-10 w-10 rounded-lg text-2xl transition focus-visible:ring-2 focus-visible:outline-none ${
            ocjena !== null && n <= ocjena ? "text-akcent" : "text-input-polja"
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
