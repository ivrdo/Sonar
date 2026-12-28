// KOMPONENTA: ArtistProfileCard

/*
    Kartica izvođača na vrhu stranice izvođača: okrugla slika, žanrovi i grad, ime,
    ocjena s brojem ocjena i pratitelja te gumbi Follow i Like.

    Ocjenu i Like dohvaća query dohvatiOcjene, a Like se sprema u bazu (GumbSvidja).

    Follow:
        - postaje "✓ Following" (obrubljeni gumb), a ponovni klik ga vraća
        - broj pratitelja se pomakne za 1 kad korisnik počne ili prestane pratiti
    Promjena se zasad pamti samo lokalno u komponenti, pa nestaje pri osvježavanju
    stranice. Kad bude postojala akcija za praćenje, poziva se u onClick.

    Props (podaci koje komponenta prima od roditelja):
        - sifStavka: stavka izvođača, za ocjenu i Like
        - image: putanja do slike (npr. "/dizajn/izvodjaci/orbita.svg")
        - name: ime izvođača (npr. "Orbita")
        - tags: popis žanrova i raspoloženja (npr. ["indie rock", "melancholic"])
        - city: grad (npr. "Zagreb"), ispisuje se iza oznaka
        - followers: broj pratitelja u trenutku učitavanja (npr. 2341),
        - following: POČETNO stanje, true ako korisnica već prati izvođača

    Koriste se Tailwind klase (boje su tokeni iz App.css):
        - rounded-xl border border-rubovi-1 bg-bijela p-4: bijela kartica sa zaobljenim rubom
        - flex items-center gap-4: slika lijevo, tekst desno
        - h-24 w-24 shrink-0 rounded-full object-cover: okrugla slika od 96px koja se ne stišće
        - min-w-0: nužan da dugi tekst ne razvuče karticu
        - text-[15px] text-tekst-druga: sivi redak žanrova i redak ocjene,
          desktop:text-[11px] manji na desktopu
        - text-[26px] leading-tight font-bold tracking-tight: ime izvođača,
          desktop:text-xl manje na desktopu
        - font-bold text-tekst-prva: broj pratitelja je podebljan
        - mt-3 flex gap-2: gumbi u redu ispod slike i teksta
        - h-10 rounded-lg px-4 text-[15px] font-semibold: gumbi, desktop:h-7 desktop:px-3
          desktop:text-[11px] manji na desktopu
        - bg-akcent text-bijela hover:bg-akcent-jaki: tirkizni gumb Follow
        - border border-akcent text-akcent hover:bg-akcent-blijedi: obrubljeni gumb Following
        - focus-visible:ring-2 focus-visible:ring-akcent: okvir pri navigaciji tipkovnicom


*/

import { useState } from "react";
import { dohvatiOcjene, useQuery } from "wasp/client/operations";
import { GumbSvidja } from "../ocjene/GumbSvidja";
import { ProsjekTekst } from "../ocjene/ProsjekTekst";

type ArtistProfileCardProps = {
  sifStavka: number;
  image: string;
  name: string;
  tags: string[];
  city: string;
  followers: number;
  following: boolean;
};

export function ArtistProfileCard({
  sifStavka,
  image,
  name,
  tags,
  city,
  followers,
  following,
}: ArtistProfileCardProps) {
  // Stanje gumba Follow. Početna vrijednost dolazi iz propsa, a klik je prebacuje
  const [isFollowing, setIsFollowing] = useState(following);
  const { data: ocjene } = useQuery(dohvatiOcjene, { sifStavka });

  // Broj pratitelja se pomakne za 1 kad korisnica počne ili prestane pratiti
  const shownFollowers =
    followers + (isFollowing ? 1 : 0) - (following ? 1 : 0);

  return (
    <section className="border-rubovi-1 bg-bijela rounded-xl border p-4">
      <div className="flex items-center gap-4">
        {/* Slika izvođača */}
        <img
          src={image}
          alt=""
          className="h-24 w-24 shrink-0 rounded-full object-cover"
        />

        <div className="min-w-0">
          {/* Žanrovi i grad, odvojeni točkicom */}
          <p className="text-tekst-druga desktop:text-[11px] text-[15px]">
            {[...tags, city].filter(Boolean).join(" · ")}
          </p>

          {/* Ime */}
          <h2 className="text-tekst-prva desktop:text-xl text-[26px] leading-tight font-bold tracking-tight">
            {name}
          </h2>

          {/* Ocjena, broj ocjena i pratitelja */}
          <p className="text-tekst-druga desktop:text-[11px] text-[15px]">
            <ProsjekTekst ocjene={ocjene} />
            {ocjene && " · "}
            <span className="text-tekst-prva font-bold">
              {shownFollowers.toLocaleString("en-US")}
            </span>{" "}
            followers
          </p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        {/* Follow / Following */}
        <button
          type="button"
          aria-pressed={isFollowing}
          onClick={() => setIsFollowing(!isFollowing)}
          className={`focus-visible:ring-akcent desktop:h-7 desktop:px-3 desktop:text-[11px] h-10 rounded-lg px-4 text-[15px] font-semibold transition focus-visible:ring-2 focus-visible:outline-none ${
            isFollowing
              ? "border-akcent bg-bijela text-akcent hover:bg-akcent-blijedi border"
              : "bg-akcent text-bijela hover:bg-akcent-jaki"
          }`}
        >
          {isFollowing ? "✓ Following" : "Follow"}
        </button>

        <GumbSvidja sifStavka={sifStavka} svidja={ocjene?.svidja ?? false} />
      </div>
    </section>
  );
}

export default ArtistProfileCard;
