import { useState } from "react";
import { useAuth } from "wasp/client/auth";
import {
  useQuery,
  dohvatiPrijave,
  dohvatiZapisnik,
  odluciOPrijavi,
  preuzmiPrijavu,
} from "wasp/client/operations";

// Nazivi u sučelju (sučelje je na engleskom)
const NAZIVI_STANJA: Record<string, string> = {
  PRIJAVLJENO: "Reported",
  U_OBRADI: "In progress",
};
const NAZIVI_RADNJI: Record<string, string> = {
  UKLANJANJE_SADRZAJA: "Content removed",
  ODBACIVANJE_PRIJAVE: "Report dismissed",
  POTVRDA_ZAHTJEVA: "Role request approved",
  ODBIJANJE_ZAHTJEVA: "Role request rejected",
  TRAZENJE_DOPUNE: "More information requested",
  SUSPENZIJA: "Account suspended",
};

export function ModerationPage() {
  const { data: user } = useAuth(); // prijavljeni korisnik
  const [greska, setGreska] = useState<string | null>(null); // poruka zadnje neuspjele radnje
  const [razloziOdluke, setRazloziOdluke] = useState<Record<number, string>>(
    {},
  ); // ključ: sifPrijava
  const { data: prijave, isLoading, error } = useQuery(dohvatiPrijave);
  const { data: zapisnik } = useQuery(dohvatiZapisnik);

  // Samo za prikaz; pravu zaštitu radi poslužitelj (zahtijevaUloge)
  if (user && user.uloga !== "MODERATOR" && user.uloga !== "ADMINISTRATOR") {
    return <p className="text-tekst-druga p-6">Not allowed.</p>;
  }

  async function preuzmi(sifPrijava: number) {
    setGreska(null);
    try {
      await preuzmiPrijavu({ sifPrijava });
    } catch (iznimka) {
      setGreska(
        iznimka instanceof Error
          ? iznimka.message
          : "Preuzimanje nije uspjelo.",
      );
    }
  }

  async function odluci(sifPrijava: number, odluka: "UKLONI" | "ODBACI") {
    setGreska(null);
    try {
      await odluciOPrijavi({
        sifPrijava,
        odluka,
        razlogOdluke: razloziOdluke[sifPrijava] ?? "",
      });
    } catch (iznimka) {
      setGreska(
        iznimka instanceof Error ? iznimka.message : "Odluka nije spremljena.",
      );
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-tekst-prva text-2xl font-bold">Reports</h1>

      {greska && (
        <p role="alert" className="text-status-crveni">
          {greska}
        </p>
      )}
      {error && (
        <p role="alert" className="text-status-crveni">
          {error.message}
        </p>
      )}
      {isLoading && <p className="text-tekst-druga">Loading…</p>}
      {prijave && prijave.length === 0 && (
        <p className="text-tekst-druga">No open reports.</p>
      )}

      {prijave?.map((p) => (
        <article
          key={p.sifPrijava}
          className="border-rubovi-2 bg-bijela flex max-w-2xl flex-col gap-3 rounded-lg border p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-tekst-prva font-semibold">
              {p.recenzija
                ? `Review by ${p.recenzija.autor.nazKorisnik}`
                : `Profile of ${p.prijavljeni?.nazKorisnik ?? "unknown user"}`}
            </h2>
            <span className="text-tekst-druga text-sm">
              {NAZIVI_STANJA[p.stanje] ?? p.stanje} ·{" "}
              {new Date(p.datum).toLocaleString("en-GB")}
            </span>
          </div>

          <blockquote className="border-rubovi-1 text-tekst-prva border-l-2 pl-3">
            {p.recenzija
              ? p.recenzija.tekst
              : (p.prijavljeni?.opis ?? "No bio")}
          </blockquote>

          <p className="text-tekst-druga text-sm">
            Reported by {p.podnositelj.nazKorisnik}: {p.razlog}
          </p>

          {p.stanje === "PRIJAVLJENO" && (
            <button
              type="button"
              onClick={() => preuzmi(p.sifPrijava)}
              className="bg-akcent text-bijela self-start rounded-md px-3 py-1.5 text-sm font-medium"
            >
              Take
            </button>
          )}

          {p.stanje === "U_OBRADI" && (
            <div className="flex flex-col gap-2">
              <label
                htmlFor={`razlog-${p.sifPrijava}`}
                className="text-tekst-druga text-sm"
              >
                Reason for decision
              </label>
              <textarea
                id={`razlog-${p.sifPrijava}`}
                value={razloziOdluke[p.sifPrijava] ?? ""}
                onChange={(e) =>
                  setRazloziOdluke({
                    ...razloziOdluke,
                    [p.sifPrijava]: e.target.value,
                  })
                }
                maxLength={500}
                rows={2}
                className="border-rubovi-1 text-tekst-prva rounded-md border px-2 py-1 text-sm"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => odluci(p.sifPrijava, "UKLONI")}
                  className="bg-status-crveni text-bijela rounded-md px-3 py-1.5 text-sm font-medium"
                >
                  Remove content
                </button>
                <button
                  type="button"
                  onClick={() => odluci(p.sifPrijava, "ODBACI")}
                  className="border-rubovi-1 text-tekst-prva rounded-md border px-3 py-1.5 text-sm"
                >
                  Dismiss report
                </button>
              </div>
            </div>
          )}
        </article>
      ))}

      <section className="flex flex-col gap-2">
        <h2 className="text-tekst-prva text-xl font-bold">Log</h2>
        {zapisnik && zapisnik.length === 0 && (
          <p className="text-tekst-druga">No decisions yet.</p>
        )}
        {zapisnik && zapisnik.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-tekst-druga">
                <tr>
                  <th className="py-2 pr-4">Time</th>
                  <th className="pr-4">Moderator</th>
                  <th className="pr-4">Action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {zapisnik.map((z) => (
                  <tr
                    key={`${z.korisnik.nazKorisnik}-${new Date(z.datumVrijemeZapis).toISOString()}`}
                    className="border-rubovi-2 text-tekst-prva border-t"
                  >
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {new Date(z.datumVrijemeZapis).toLocaleString("en-GB")}
                    </td>
                    <td className="pr-4">{z.korisnik.nazKorisnik}</td>
                    <td className="pr-4">
                      {NAZIVI_RADNJI[z.vrstaRadnje] ?? z.vrstaRadnje}
                    </td>
                    <td>{z.opis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
