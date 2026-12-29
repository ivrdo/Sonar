import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { KorisnikUloga } from "@prisma/client";
import { useAuth } from "wasp/client/auth";
import {
  useQuery,
  dohvatiKorisnike,
  promijeniUlogu,
  deaktivirajRacun,
  dohvatiPraviloSuspenzije,
  postaviPraviloSuspenzije,
} from "wasp/client/operations";

// Nazivi uloga u sučelju (sučelje je na engleskom)
const NAZIVI_ULOGA: Record<KorisnikUloga, string> = {
  SLUSATELJ: "Listener",
  IZVODJAC: "Artist",
  UPRAVITELJ_MJESTA: "Venue manager",
  MODERATOR: "Moderator",
  ADMINISTRATOR: "Administrator",
};
// Nazivi statusa računa u sučelju
const NAZIVI_STATUSA: Record<string, string> = {
  AKTIVAN: "Active",
  SUSPENDIRAN: "Suspended",
  DEAKTIVIRAN: "Deactivated",
};
// Uloge koje se mogu odabrati (iste kao DOPUSTENE_ULOGE u pravila.ts)
const ZA_ODABIR: KorisnikUloga[] = ["SLUSATELJ", "MODERATOR", "ADMINISTRATOR"];

export function AdminPage() {
  const { data: user } = useAuth(); // prijavljeni korisnik
  const [upit, setUpit] = useState(""); // tekst iz polja za pretragu
  const [greska, setGreska] = useState<string | null>(null); // poruka zadnje neuspjele akcije
  const {
    data: korisnici,
    isLoading,
    error,
  } = useQuery(dohvatiKorisnike, { upit });

  // pravilo suspenzije (F-044): polja obrasca i poruka o spremanju
  const { data: pravilo } = useQuery(dohvatiPraviloSuspenzije);
  const [broj, setBroj] = useState("");
  const [trajanje, setTrajanje] = useState("");
  const [spremljeno, setSpremljeno] = useState(false);

  // kad pravilo stigne s poslužitelja, upiše se u polja
  useEffect(() => {
    if (pravilo) {
      setBroj(String(pravilo.brojUklonjenihDoSuspenzije));
      setTrajanje(String(pravilo.trajanjeSuspenzijeDana));
    }
  }, [pravilo]);

  // Samo za prikaz; pravu zaštitu radi poslužitelj (zahtijevajUlogu)
  if (user && user.uloga !== "ADMINISTRATOR") {
    return <p className="text-tekst-druga p-6">Not allowed.</p>;
  }

  async function promijeni(sifKorisnik: number, uloga: KorisnikUloga) {
    setGreska(null);
    try {
      await promijeniUlogu({ sifKorisnik, uloga });
    } catch (e) {
      setGreska(
        e instanceof Error ? e.message : "Promjena uloge nije uspjela.",
      );
    }
  }

  async function deaktiviraj(sifKorisnik: number, ime: string) {
    if (
      !window.confirm(
        `Deactivate ${ime}? They will be signed out and cannot sign in again.`,
      )
    ) {
      return;
    }
    setGreska(null);
    try {
      await deaktivirajRacun({ sifKorisnik });
    } catch (e) {
      setGreska(e instanceof Error ? e.message : "Deaktivacija nije uspjela.");
    }
  }

  async function spremiPravilo(e: FormEvent) {
    e.preventDefault();
    setGreska(null);
    setSpremljeno(false);
    try {
      await postaviPraviloSuspenzije({
        broj: Number(broj),
        trajanje: Number(trajanje),
      });
      setSpremljeno(true);
    } catch (pogreska) {
      setGreska(
        pogreska instanceof Error
          ? pogreska.message
          : "Spremanje pravila nije uspjelo.",
      );
    }
  }

  return (
    <div className="flex flex-col gap-4 p-6">
      <h1 className="text-tekst-prva text-2xl font-bold">Users</h1>

      <label className="text-tekst-druga flex max-w-md flex-col gap-1 text-sm">
        Search by name or email
        <input
          value={upit}
          onChange={(e) => setUpit(e.target.value)}
          className="border-rubovi-1 text-tekst-prva rounded-lg border px-3 py-2"
        />
      </label>

      <div className="border-rubovi-2 max-w-md border-t pt-4">
        <h2 className="text-tekst-prva text-xl font-bold">Suspension rule</h2>
        <p className="text-tekst-druga text-sm">
          After this many removed contents an account is suspended automatically
          for the given number of days. The rule applies from the next removal
          decision.
        </p>
        <form onSubmit={spremiPravilo} className="mt-3 flex flex-col gap-3">
          <label className="text-tekst-druga flex flex-col gap-1 text-sm">
            Removed contents until suspension
            <input
              type="number"
              min={1}
              value={broj}
              onChange={(e) => {
                setBroj(e.target.value);
                setSpremljeno(false);
              }}
              className="border-rubovi-1 text-tekst-prva rounded-lg border px-3 py-2"
            />
          </label>
          <label className="text-tekst-druga flex flex-col gap-1 text-sm">
            Suspension duration (days)
            <input
              type="number"
              min={1}
              value={trajanje}
              onChange={(e) => {
                setTrajanje(e.target.value);
                setSpremljeno(false);
              }}
              className="border-rubovi-1 text-tekst-prva rounded-lg border px-3 py-2"
            />
          </label>
          <button
            type="submit"
            className="focus-visible:ring-akcent h-10 rounded-lg bg-akcent px-4 text-sm font-semibold text-bijela transition hover:bg-akcent-jaki focus-visible:ring-2 focus-visible:outline-none"
          >
            Save rule
          </button>
        </form>
        {spremljeno && (
          <p role="status" className="text-tekst-druga mt-2 text-sm">
            Rule saved. It applies from the next removal decision.
          </p>
        )}
      </div>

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

      {korisnici && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-tekst-druga">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="pr-4">Email</th>
                <th className="pr-4">Role</th>
                <th className="pr-4">Status</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {korisnici.map((k) => {
                // k = korisnik u ovom retku; ja = je li to prijavljeni administrator;
                // moze = smije li se njegov račun deaktivirati
                const ja = k.id === user?.id;
                const moze =
                  !ja && (k.status === "AKTIVAN" || k.status === "SUSPENDIRAN");
                return (
                  <tr
                    key={k.id}
                    className="border-rubovi-2 text-tekst-prva border-t"
                  >
                    <td className="py-2 pr-4">{k.nazKorisnik}</td>
                    <td className="pr-4">{k.email}</td>
                    <td className="pr-4">
                      <select
                        aria-label={`Role for ${k.nazKorisnik}`}
                        value={k.uloga}
                        disabled={ja}
                        onChange={(e) =>
                          promijeni(k.id, e.target.value as KorisnikUloga)
                        }
                        className="border-rubovi-1 rounded-md border px-2 py-1"
                      >
                        {!ZA_ODABIR.includes(k.uloga) && (
                          <option value={k.uloga} disabled>
                            {NAZIVI_ULOGA[k.uloga]}
                          </option>
                        )}
                        {ZA_ODABIR.map((u) => (
                          <option key={u} value={u}>
                            {NAZIVI_ULOGA[u]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="pr-4">
                      {NAZIVI_STATUSA[k.status] ?? k.status}
                    </td>
                    <td>
                      {moze && (
                        <button
                          type="button"
                          onClick={() => deaktiviraj(k.id, k.nazKorisnik)}
                          className="text-status-crveni hover:underline"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
