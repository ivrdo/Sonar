// UREĐIVANJE PROFILA (F-003)
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import {
  dohvatiMojProfil,
  spremiProfil,
  useQuery,
} from "wasp/client/operations";
import { Link } from "wasp/client/router";
import type { MojProfil } from "./operations";
import { KARTICA, POLJE, PoljaObavijesti, PoljeGrad, Poruka } from "./polja";
import { porukaGreske, porukePolja } from "./poruke";
import {
  NAJVECA_DULJINA_IMENA,
  NAJVECA_DULJINA_OPISA,
  type GreskeProfila,
  type UnosProfila,
} from "./pravila";

export function EditProfilePage() {
  const { data: profil, isLoading, error } = useQuery(dohvatiMojProfil);

  return (
    <div className="desktop:p-8 mx-auto w-full max-w-2xl p-4">
      {isLoading && <p className="text-tekst-druga">Loading…</p>}
      {error && (
        <p role="alert" className="text-status-crveni">
          {porukaGreske(error)}
        </p>
      )}
      {/* Obrazac se crta tek kad profil stigne, pa početne vrijednosti uzima iz njega */}
      {profil && <Obrazac profil={profil} />}
    </div>
  );
}

function Obrazac({ profil }: { profil: MojProfil }) {
  const navigate = useNavigate();
  const [unos, setUnos] = useState<UnosProfila>({
    nazKorisnik: profil.nazKorisnik,
    opis: profil.opis ?? "",
    sifMjesto: profil.mjesto?.sifMjesto ?? null,
    maxUdaljenostKm: profil.maxUdaljenostKm,
    postavkeObavijesti: profil.postavkeObavijesti,
  });
  const [greske, setGreske] = useState<GreskeProfila>({});
  const [greskaSpremanja, setGreskaSpremanja] = useState<string | null>(null);
  const [sprema, setSprema] = useState(false);

  function promijeni(promjena: Partial<UnosProfila>) {
    setUnos((prije) => ({ ...prije, ...promjena }));
    // Poruka uz polje nestaje čim ga korisnik promijeni
    setGreske((prije) => {
      const ostale = { ...prije };
      for (const polje of Object.keys(promjena)) {
        delete ostale[polje as keyof UnosProfila];
      }
      return ostale;
    });
  }

  async function spremi(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGreskaSpremanja(null);

    const nove = porukePolja(unos);
    setGreske(nove);
    const [prvo] = Object.keys(nove);
    if (prvo) {
      // Fokus na prvo neispravno polje; name polja jednak je ključu u UnosProfila
      const polje = e.currentTarget.elements.namedItem(prvo);
      if (polje instanceof HTMLElement) polje.focus();
      return;
    }

    setSprema(true);
    try {
      await spremiProfil(unos);
      navigate("/profile");
    } catch (iznimka) {
      setGreskaSpremanja(porukaGreske(iznimka));
      setSprema(false);
    }
  }

  return (
    <form onSubmit={spremi} noValidate className="flex flex-col gap-4">
      <section className={KARTICA}>
        <h2 className="font-bold">Profile</h2>

        <div className="flex flex-col gap-1">
          <label htmlFor="nazKorisnik" className="text-sm font-medium">
            Name or nickname
          </label>
          <input
            id="nazKorisnik"
            name="nazKorisnik"
            autoComplete="nickname"
            required
            maxLength={NAJVECA_DULJINA_IMENA}
            value={unos.nazKorisnik}
            onChange={(e) => promijeni({ nazKorisnik: e.target.value })}
            aria-invalid={!!greske.nazKorisnik}
            aria-describedby="nazKorisnik-poruka"
            className={POLJE}
          />
          <Poruka
            id="nazKorisnik-poruka"
            greska={greske.nazKorisnik}
            pomoc="Shown next to your reviews."
          />
        </div>

        <PoljeGrad
          sifMjesto={unos.sifMjesto}
          trenutacni={profil.mjesto}
          greska={greske.sifMjesto}
          onPromjena={promijeni}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="opis" className="text-sm font-medium">
            About you
          </label>
          <textarea
            id="opis"
            name="opis"
            rows={4}
            maxLength={NAJVECA_DULJINA_OPISA}
            value={unos.opis}
            onChange={(e) => promijeni({ opis: e.target.value })}
            aria-invalid={!!greske.opis}
            aria-describedby="opis-poruka"
            className={POLJE}
          />
          <Poruka
            id="opis-poruka"
            greska={greske.opis}
            pomoc={`${unos.opis.length} / ${NAJVECA_DULJINA_OPISA}`}
          />
        </div>
      </section>

      <section className={KARTICA}>
        <h2 className="font-bold">Notifications</h2>

        <PoljaObavijesti
          postavke={unos.postavkeObavijesti}
          maxUdaljenostKm={unos.maxUdaljenostKm}
          greskaUdaljenosti={greske.maxUdaljenostKm}
          onPromjena={promijeni}
        />
      </section>

      {greskaSpremanja && (
        <p role="alert" className="text-status-crveni">
          {greskaSpremanja}
        </p>
      )}

      <div className="flex items-center justify-end gap-3">
        <Link
          to="/profile"
          className="text-tekst-druga focus-visible:ring-akcent rounded-lg px-3 py-1.5 text-sm font-semibold hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          Cancel
        </Link>
        <button type="submit" disabled={sprema} className="gumb-akcent">
          {sprema ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
