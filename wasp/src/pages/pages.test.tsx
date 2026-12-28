import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router";

// Landing sam traži podatke preko useQuery. Umjesto poslužitelja vraćamo gotove podatke.
vi.mock("wasp/client/operations", () => ({
  dohvatiNadolazeceKoncerte: "dohvatiNadolazeceKoncerte",
  dohvatiPopularneIzvodjace: "dohvatiPopularneIzvodjace",
  dohvatiMjesta: "dohvatiMjesta",
  dohvatiKoncert: "dohvatiKoncert",
  dohvatiIzvodjaca: "dohvatiIzvodjaca",
  prijaviNaKoncert: vi.fn(),
  dohvatiOcjene: "dohvatiOcjene",
  dohvatiRecenzije: "dohvatiRecenzije",
  dohvatiSazetkeStavki: "dohvatiSazetkeStavki",
  spremiOcjenu: vi.fn(),
  postaviSvidja: vi.fn(),
  objaviRecenziju: vi.fn(),
  obrisiOcjenu: vi.fn(),
  obrisiRecenziju: vi.fn(),
  useQuery: (query: string) => {
    if (query === "dohvatiKoncert") {
      return {
        data: {
          sifKoncert: 5,
          datumVrijeme: new Date("2026-11-20T19:00:00Z"),
          stanjeGumba: "APPLY",
          slobodnaMjesta: 50,
          izvodjaci: [
            { mbid: "m1", nazIzvodjaca: "Orbita" },
            { mbid: "m2", nazIzvodjaca: "Kiša u Svibnju" },
          ],
          mjesto: {
            nazMjestoKoncerta: "Dom kulture",
            adresaMjestoKoncerta: "Trg 1",
            kapacitet: 350,
            mjesto: { nazMjesto: "Zagreb" },
          },
        },
        isLoading: false,
      };
    }
    if (query === "dohvatiOcjene") {
      return {
        data: {
          prosjek: 4.2,
          broj: 5,
          raspodjela: [0, 0, 1, 2, 2],
          mojaOcjena: null,
          svidja: false,
        },
        isLoading: false,
      };
    }
    if (query === "dohvatiRecenzije") {
      return {
        data: { ukupno: 0, recenzije: [], mojTekst: null },
        isLoading: false,
      };
    }
    if (query === "dohvatiSazetkeStavki") {
      return {
        data: [{ sifStavka: 110, prosjek: 3.7, svidja: false }],
        isLoading: false,
      };
    }
    if (query === "dohvatiIzvodjaca") {
      return {
        data: {
          sifStavka: 100,
          nazIzvodjaca: "Orbita",
          biografija: "Indie sastav iz Zagreba.",
          albumi: [
            {
              sifAlbum: 1,
              nazAlbum: "Valovi",
              godinaIzdanja: 2022,
              pjesme: [
                {
                  sifPjesma: 10,
                  sifStavka: 110,
                  nazPjesma: "Bez mjeseca",
                  trajanje: 215,
                },
              ],
            },
          ],
          pjesme: [],
        },
        isLoading: false,
      };
    }
    if (query === "dohvatiNadolazeceKoncerte") {
      return {
        data: [
          {
            id: 11,
            title: "Orbita + Kiša u Svibnju",
            startsAt: new Date("2026-11-20T20:00:00"),
            venue: "Dom kulture, Zagreb",
          },
        ],
        isLoading: false,
      };
    }
    if (query === "dohvatiMjesta") {
      return {
        data: [{ id: 1, name: "Dom kulture", city: "Zagreb", upcoming: 2 }],
        isLoading: false,
      };
    }
    return {
      data: [{ id: "a", name: "Plavi sat", genre: "acoustic" }],
      isLoading: false,
    };
  },
}));

// Waspov Link zamijenimo običnim <a>
vi.mock("wasp/client/router", () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Link: ({ to, params, children, ...rest }: any) => (
    <a href={to.replace(":id", String(params?.id))} {...rest}>
      {children}
    </a>
  ),
}));

import { UpcomingConcertsSection } from "../components/UpcomingConcertsSection";
import { PopularArtists } from "../components/PopularArtists";
import { VenuesSection } from "../components/VenuesSection";
import { ConcertDetailPage } from "./ConcertDetailPage";
import { ArtistPage } from "./ArtistPage";

describe("Sekcije landinga", () => {
  it("prikazuju koncert, izvođača i mjesto iz querya", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/">
        <UpcomingConcertsSection />
        <PopularArtists />
        <VenuesSection />
      </StaticRouter>,
    );

    expect(html).toContain("Orbita + Kiša u Svibnju");
    expect(html).toContain("Fri 20 Nov · 20:00 · Dom kulture, Zagreb");
    expect(html).toContain("Plavi sat");
    expect(html).toContain("Dom kulture");
  });
});

describe("ConcertDetailPage", () => {
  it("prikazuje naslov koncerta i gumb Apply", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/concerts/5">
        <ConcertDetailPage />
      </StaticRouter>,
    );

    expect(html).toContain("Orbita + Kiša u Svibnju");
    expect(html).toContain("Apply");
  });
});

describe("ArtistPage", () => {
  it("prikazuje ime izvođača i diskografiju", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/artists/abc">
        <ArtistPage />
      </StaticRouter>,
    );

    expect(html).toContain("Orbita");
    expect(html).toContain("Valovi");
    expect(html).toContain("Bez mjeseca");
    expect(html).toContain("4.2 ★ · 5 ratings"); // ocjena izvođača
    expect(html).toContain("★ 3.7"); // ocjena pjesme
  });
});

import { LandingPage } from "./LandingPage";
vi.mock("wasp/client/auth", () => ({
  useAuth: () => ({ data: null, isLoading: false }),
}));

describe("LandingPage", () => {
  it("prikazuje sekcije koncerata, izvođača i mjesta", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/">
        <LandingPage />
      </StaticRouter>,
    );

    expect(html).toMatch(/Upcoming [Cc]oncerts/);
    expect(html).toContain("Popular on Sonar");
    expect(html).toContain("Venues");
  });
});
