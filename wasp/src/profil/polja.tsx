// POLJA koja dijele uređivanje profila (F-003) i onboarding (F-004)
import { dohvatiGradove, useQuery } from "wasp/client/operations";
import type { Grad } from "./operations";
import {
  NAJMANJI_RADIJUS_KM,
  NAJVECI_RADIJUS_KM,
  type PostavkeObavijesti,
  type UnosPostavki,
} from "./pravila";

export const KARTICA =
  "border-rubovi-2 bg-bijela flex flex-col gap-4 rounded-xl border p-5";
// scroll-mt i scroll-mb: polje koje dobije fokus ne završi ispod gornje trake ni donjih tabova
export const POLJE =
  "scroll-mt-28 scroll-mb-24 border-input-polja bg-bijela text-tekst-prva focus-visible:ring-akcent aria-invalid:border-status-crveni w-full rounded-lg border px-3 py-2 focus-visible:ring-2 focus-visible:outline-none";

type Promjena = { onPromjena: (promjena: Partial<UnosPostavki>) => void };

export function PoljeGrad({
  sifMjesto,
  trenutacni = null,
  greska,
  onPromjena,
}: Promjena & {
  sifMjesto: number | null;
  trenutacni?: Grad | null; // već spremljeni grad
  greska?: string;
}) {
  const { data: gradovi, error } = useQuery(dohvatiGradove);
  // Dok se popis ne učita, u izborniku je barem trenutačni grad
  const ponudeni = gradovi ?? (trenutacni ? [trenutacni] : []);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="sifMjesto" className="text-sm font-medium">
        City
      </label>
      <select
        id="sifMjesto"
        name="sifMjesto"
        value={sifMjesto ?? ""}
        onChange={(e) =>
          onPromjena({
            sifMjesto: e.target.value ? Number(e.target.value) : null,
          })
        }
        aria-invalid={!!greska}
        aria-describedby="sifMjesto-poruka"
        className={POLJE}
      >
        <option value="">No city</option>
        {ponudeni.map((g) => (
          <option key={g.sifMjesto} value={g.sifMjesto}>
            {g.nazMjesto}
          </option>
        ))}
      </select>
      <Poruka
        id="sifMjesto-poruka"
        greska={
          greska ??
          (error
            ? "We couldn't load the list of cities. Please try again later."
            : undefined)
        }
        pomoc="Used for distances to concerts. Artists and venues never see it."
      />
    </div>
  );
}

export function PoljaObavijesti({
  postavke,
  maxUdaljenostKm,
  greskaUdaljenosti,
  onPromjena,
}: Promjena & {
  postavke: PostavkeObavijesti;
  maxUdaljenostKm: number;
  greskaUdaljenosti?: string;
}) {
  const promijeniKanal = (kanal: Partial<PostavkeObavijesti>) =>
    onPromjena({ postavkeObavijesti: { ...postavke, ...kanal } });

  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">
          How should we reach you?
        </legend>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={postavke.uAplikaciji}
            onChange={(e) => promijeniKanal({ uAplikaciji: e.target.checked })}
            className="accent-akcent h-4 w-4"
          />
          In the app
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={postavke.email}
            onChange={(e) => promijeniKanal({ email: e.target.checked })}
            className="accent-akcent h-4 w-4"
          />
          Email
        </label>
      </fieldset>

      <div className="flex flex-col gap-1">
        <label htmlFor="maxUdaljenostKm" className="text-sm font-medium">
          Concerts within{" "}
          <span className="text-akcent">{maxUdaljenostKm} km</span>
        </label>
        <input
          id="maxUdaljenostKm"
          name="maxUdaljenostKm"
          type="range"
          min={NAJMANJI_RADIJUS_KM}
          max={NAJVECI_RADIJUS_KM}
          step={5}
          value={maxUdaljenostKm}
          onChange={(e) =>
            onPromjena({ maxUdaljenostKm: Number(e.target.value) })
          }
          aria-valuetext={`${maxUdaljenostKm} km`}
          aria-invalid={!!greskaUdaljenosti}
          aria-describedby="maxUdaljenostKm-poruka"
          className="accent-akcent w-full"
        />
        <Poruka
          id="maxUdaljenostKm-poruka"
          greska={greskaUdaljenosti}
          pomoc={`From ${NAJMANJI_RADIJUS_KM} to ${NAJVECI_RADIJUS_KM} km.`}
        />
      </div>
    </>
  );
}

// Redak ispod polja: greška ako postoji, inače kratka pomoć
export function Poruka({
  id,
  greska,
  pomoc,
}: {
  id: string;
  greska?: string;
  pomoc: string;
}) {
  return (
    <p
      id={id}
      className={`text-sm ${greska ? "text-status-crveni" : "text-tekst-druga"}`}
    >
      {greska ?? pomoc}
    </p>
  );
}
