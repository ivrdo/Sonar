// KOMPONENTA: AboutArtist (dizajn 3.3)
/*
    Dio stranice izvođača "About" u desnom stupcu: kratak opis izvođača, poveznice
    na njegove stranice (web, Bandcamp...) i sitan tekst s izvorima podataka.

    Props:
    - description: opis izvođača (tekst, može biti prazan)
    - links: popis poveznica, svaka ima label (što piše) i url (kamo vodi)

    Poveznice se otvaraju u novom tabu (target="_blank"). rel="noopener noreferrer"
    je zaštita da otvorena stranica ne dobije pristup ovoj. Ako nema ni opisa ni
    poveznica, cijeli dio se ne prikazuje.

    Koriste se Tailwind klase:
    - mb-3 text-lg font-bold text-tekst-prva: naslov dijela (desktop manji)
    - rounded-xl border border-rubovi-1 bg-bijela p-4: bijela kartica
    - leading-relaxed: malo veći razmak među retcima opisa
    - divide-y divide-rubovi-1: tanka crta između poveznica
    - flex items-center gap-3: ikona, tekst i strelica u jednom retku
    - min-w-0 flex-1 + truncate: dugi tekst se skrati umjesto da razvuče red
    - hover:bg-akcent-blijedi: red se blago oboji kad se pređe mišem
    - bg-akcent + mask: ikona poveznice obojana tirkiznom bojom
    - h-5 w-5 opacity-60: strelica (ikona chev), posvijetljena da bude siva
    - text-xs text-tekst-druga: sitan tekst s izvorima podataka
*/

export type AboutLink = {
  label: string;
  url: string;
};

type AboutProps = {
  description: string;
  links: AboutLink[];
};

export function AboutArtist({ description, links }: AboutProps) {
  // Ako nema ni opisa ni poveznica, cijeli dio se ne prikazuje
  if (!description && links.length === 0) {
    return null;
  }

  return (
    <section>
      <h2 className="text-tekst-prva desktop:mb-2 desktop:text-xs mb-3 text-lg font-bold">
        About
      </h2>

      <div className="border-rubovi-1 bg-bijela desktop:p-3 rounded-xl border p-4">
        {description && (
          <p className="text-tekst-prva desktop:text-[11px] text-[15px] leading-relaxed">
            {description}
          </p>
        )}

        {links.length > 0 && (
          <ul className="divide-rubovi-1 mt-3 divide-y">
            {links.map((link) => (
              <li key={link.url}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:bg-akcent-blijedi focus-visible:ring-akcent desktop:py-2 flex items-center gap-3 py-3 transition focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span
                    className="bg-akcent h-4 w-4 shrink-0"
                    style={{
                      maskImage: "url(/dizajn/ikone/link.svg)",
                      WebkitMaskImage: "url(/dizajn/ikone/link.svg)",
                      maskRepeat: "no-repeat",
                      WebkitMaskRepeat: "no-repeat",
                      maskSize: "contain",
                      WebkitMaskSize: "contain",
                      maskPosition: "center",
                      WebkitMaskPosition: "center",
                    }}
                  />
                  <span className="text-tekst-prva desktop:text-[11px] min-w-0 flex-1 truncate text-[15px] font-semibold">
                    {link.label}
                  </span>
                  <img
                    src="/dizajn/ikone/chev.svg"
                    alt=""
                    className="h-5 w-5 shrink-0 opacity-60"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}

        {/* Izvori podataka su isti za sve izvođače, pa nisu prop */}
        <p className="text-tekst-druga desktop:text-[10px] mt-3 text-xs">
          Data: MusicBrainz · Last.fm · ListenBrainz · Image: fanart.tv
        </p>
      </div>
    </section>
  );
}

export default AboutArtist;
