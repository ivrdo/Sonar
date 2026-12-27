// KOMPONENTA: GumbSvidja
/*
    Srce za oznaku "sviđa mi se" na izvođaču, albumu ili pjesmi.
    Sprema se u bazu; Wasp zatim osvježi queryje, pa novo stanje stiže kroz prop svidja.
    Neprijavljenog korisnika klik vodi na prijavu.

    Props:
        - sifStavka: stavka koja se označava
        - svidja: je li je trenutni korisnik već označio
        - samoIkona: true za red u popisu pjesama (bez teksta Like / Liked)
*/
import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "wasp/client/auth";
import { postaviSvidja } from "wasp/client/operations";
import { porukaGreske } from "./poruke";

type GumbSvidjaProps = {
  sifStavka: number;
  svidja: boolean;
  samoIkona?: boolean;
};

export function GumbSvidja({
  sifStavka,
  svidja,
  samoIkona = false,
}: GumbSvidjaProps) {
  const { data: user, isLoading: provjeraPrijave } = useAuth();
  const navigate = useNavigate();
  const [saljeSe, setSaljeSe] = useState(false);
  const [greska, setGreska] = useState("");

  async function klik() {
    if (!user) {
      navigate("/login");
      return;
    }
    setGreska("");
    setSaljeSe(true);
    try {
      await postaviSvidja({ sifStavka, svidja: !svidja });
    } catch (e) {
      setGreska(porukaGreske(e));
    }
    setSaljeSe(false);
  }

  const izgled = samoIkona
    ? `h-8 w-8 justify-center hover:bg-akcent-blijedi ${svidja ? "text-akcent" : "text-tekst-prva"}`
    : "border-akcent bg-bijela text-akcent hover:bg-akcent-blijedi desktop:h-7 desktop:px-3 desktop:text-[11px] h-10 gap-2 border px-4 text-[15px] font-semibold";

  return (
    <>
      <button
        type="button"
        onClick={klik}
        disabled={saljeSe || provjeraPrijave}
        aria-pressed={svidja}
        aria-label={samoIkona ? "Like song" : undefined}
        className={`focus-visible:ring-akcent flex items-center rounded-lg transition focus-visible:ring-2 focus-visible:outline-none ${izgled}`}
      >
        {/* Srce kao maska da preuzme boju teksta. Puno kad je označeno, inače prazno */}
        <span
          aria-hidden="true"
          className={`h-4 w-4 bg-current ${
            svidja
              ? "[mask:url(/dizajn/ikone/heartf.svg)_center/contain_no-repeat]"
              : "[mask:url(/dizajn/ikone/heart.svg)_center/contain_no-repeat]"
          }`}
        />
        {!samoIkona && (svidja ? "Liked" : "Like")}
      </button>
      {greska && (
        <span role="alert" className="text-status-crveni text-xs">
          {greska}
        </span>
      )}
    </>
  );
}
