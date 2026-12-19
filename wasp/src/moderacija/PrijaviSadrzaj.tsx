import { useState, type FormEvent } from "react";
import { useAuth } from "wasp/client/auth";
import { prijaviSadrzaj } from "wasp/client/operations";
import { RAZLOZI_PRIJAVE } from "./pravila";

// Gumb „Report” uz recenziju ili profil (F-029). Proslijediti točno jedno: sifRecenzija ili sifPrijavljeni.
type Props = {
  sifRecenzija?: number; // recenzija uz koju stoji gumb, ili
  sifPrijavljeni?: number; // sifKorisnik vlasnika profila na kojem stoji gumb
};

export function PrijaviSadrzaj({ sifRecenzija, sifPrijavljeni }: Props) {
  const { data: user } = useAuth(); // prijavljeni korisnik
  const [otvoreno, setOtvoreno] = useState(false); // je li obrazac prikazan
  const [razlog, setRazlog] = useState(""); // odabrani razlog
  const [opis, setOpis] = useState(""); // neobavezan opis
  const [greska, setGreska] = useState<string | null>(null); // poruka ako slanje ne uspije
  const [poslano, setPoslano] = useState(false); // je li prijava poslana

  // Neprijavljeni korisnik ne vidi gumb
  if (!user) return null;
  if (poslano)
    return (
      <p className="text-tekst-druga text-sm">
        Reported. A moderator will review it.
      </p>
    );
  if (!otvoreno) {
    return (
      <button
        type="button"
        onClick={() => setOtvoreno(true)}
        className="text-tekst-druga text-sm hover:underline"
      >
        Report
      </button>
    );
  }

  async function posalji(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); // bez ovoga preglednik ponovno učita stranicu
    setGreska(null);
    try {
      await prijaviSadrzaj({ sifRecenzija, sifPrijavljeni, razlog, opis });
      setPoslano(true);
    } catch (iznimka) {
      setGreska(
        iznimka instanceof Error ? iznimka.message : "Prijava nije poslana.",
      );
    }
  }

  return (
    <form
      onSubmit={posalji}
      className="border-rubovi-1 flex flex-col gap-3 rounded-lg border p-3 text-sm"
    >
      <fieldset className="flex flex-col gap-1">
        <legend className="text-tekst-prva mb-1 font-medium">
          Why are you reporting this?
        </legend>
        {RAZLOZI_PRIJAVE.map((moguciRazlog) => (
          <label
            key={moguciRazlog}
            className="text-tekst-druga flex items-center gap-2"
          >
            <input
              type="radio"
              name="razlog"
              value={moguciRazlog}
              checked={razlog === moguciRazlog}
              onChange={() => setRazlog(moguciRazlog)}
            />
            {moguciRazlog}
          </label>
        ))}
      </fieldset>

      <label className="text-tekst-druga flex flex-col gap-1">
        Details (optional)
        <textarea
          value={opis}
          onChange={(e) => setOpis(e.target.value)}
          maxLength={500}
          rows={3}
          className="border-rubovi-1 text-tekst-prva rounded-md border px-2 py-1"
        />
      </label>

      {greska && (
        <p role="alert" className="text-status-crveni">
          {greska}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!razlog}
          className="bg-akcent text-bijela rounded-md px-3 py-1.5 font-medium disabled:opacity-50"
        >
          Send report
        </button>
        <button
          type="button"
          onClick={() => setOtvoreno(false)}
          className="text-tekst-druga px-3 py-1.5 hover:underline"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
