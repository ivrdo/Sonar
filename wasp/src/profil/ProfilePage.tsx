// STRANICA PROFILA (F-003): vlastiti profil prijavljenog korisnika
import { logout } from "wasp/client/auth";
import { dohvatiMojProfil, useQuery } from "wasp/client/operations";
import { Link } from "wasp/client/router";
import { inicijali } from "../components/Navbar";
import { KARTICA } from "./polja";
import { porukaGreske } from "./poruke";
import type { PostavkeObavijesti } from "./pravila";

export function ProfilePage() {
  const { data: profil, isLoading, error } = useQuery(dohvatiMojProfil);

  return (
    <div className="desktop:p-8 mx-auto flex w-full max-w-2xl flex-col gap-4 p-4">
      {isLoading && <p className="text-tekst-druga">Loading…</p>}
      {error && (
        <p role="alert" className="text-status-crveni">
          {porukaGreske(error)}
        </p>
      )}

      {profil && (
        <>
          <section className={KARTICA}>
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="bg-akcent-mekani text-akcent flex h-16 w-16 flex-none items-center justify-center rounded-full text-xl font-bold"
              >
                {inicijali(profil.nazKorisnik)}
              </span>
              <div className="min-w-0">
                <h1 className="text-xl font-bold break-words">
                  {profil.nazKorisnik}
                </h1>
                <p className="text-tekst-druga text-sm">
                  {profil.mjesto?.nazMjesto ?? "No city added"}
                </p>
              </div>
            </div>
            <p
              className={`break-words whitespace-pre-line ${profil.opis ? "" : "text-tekst-druga"}`}
            >
              {profil.opis ?? "You haven't written anything about yourself."}
            </p>
            <Link
              to="/profile/edit"
              className="border-akcent text-akcent hover:bg-akcent-blijedi focus-visible:ring-akcent self-start rounded-lg border px-4 py-1.5 text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none"
            >
              Edit profile
            </Link>
          </section>

          <section className={KARTICA}>
            <h2 className="font-bold">Notifications</h2>
            <dl className="flex flex-col gap-3 text-sm">
              <Podatak naziv="How we reach you">
                {opisiKanale(profil.postavkeObavijesti)}
              </Podatak>
              <Podatak naziv="Concerts within">
                {profil.maxUdaljenostKm} km
              </Podatak>
            </dl>
          </section>
        </>
      )}

      {/* Odjava je dostupna i kad se profil ne učita; na mobitelu je ovo jedino mjesto za nju */}
      <section className={KARTICA}>
        <h2 className="font-bold">Account</h2>
        {profil?.email && (
          <p className="text-tekst-druga text-sm break-words">
            Signed in as {profil.email}
          </p>
        )}
        <button
          type="button"
          onClick={() => logout()}
          className="border-rubovi-1 hover:bg-pozadinska focus-visible:ring-akcent self-start rounded-lg border px-4 py-1.5 text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none"
        >
          Sign out
        </button>
      </section>
    </div>
  );
}

function Podatak({
  naziv,
  children,
}: {
  naziv: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-tekst-druga">{naziv}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function opisiKanale({ uAplikaciji, email }: PostavkeObavijesti): string {
  if (uAplikaciji && email) return "In the app and by email";
  if (uAplikaciji) return "In the app";
  if (email) return "By email";
  return "Notifications are off";
}
