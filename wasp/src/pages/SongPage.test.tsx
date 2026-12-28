import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router";

// Što će lažni useQuery vratiti u pojedinom testu
const odgovor = vi.hoisted(() => ({
  trenutni: {} as Record<string, unknown>,
}));

vi.mock("wasp/client/operations", () => ({
  dohvatiPjesmu: "dohvatiPjesmu",
  dohvatiOcjene: "dohvatiOcjene",
  dohvatiRecenzije: "dohvatiRecenzije",
  useQuery: (query: string, args: { sifStavka?: number }) => {
    if (query === "dohvatiPjesmu") return odgovor.trenutni;
    // Ocjene postoje samo za stavku pjesme (100), da test otkrije krivu šifru
    if (args.sifStavka !== 100) return { data: undefined };
    return {
      data:
        query === "dohvatiOcjene"
          ? {
              prosjek: 4.5,
              broj: 2,
              raspodjela: [0, 0, 0, 1, 1],
              mojaOcjena: null,
              svidja: true,
            }
          : { ukupno: 0, mojTekst: null, recenzije: [] },
    };
  },
}));

vi.mock("wasp/client/auth", () => ({
  useAuth: () => ({ data: null, isLoading: false }),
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

import { SongPage } from "./SongPage";

function prikazi(): string {
  return renderToStaticMarkup(
    <StaticRouter location="/songs/10">
      <SongPage />
    </StaticRouter>,
  );
}

const pjesmaSAlbumom = {
  sifPjesma: 10,
  sifStavka: 100,
  nazPjesma: "Bez mjeseca",
  trajanje: 215,
  sifAlbum: 1,
  izvodjac: { mbid: "m1", nazIzvodjaca: "Orbita" },
  album: { sifAlbum: 1, nazAlbum: "Valovi" },
};

describe("SongPage", () => {
  it("prikazuje pjesmu s izvođačem, albumom i trajanjem", () => {
    odgovor.trenutni = { data: pjesmaSAlbumom, isLoading: false };
    const html = prikazi();

    expect(html).toContain("Bez mjeseca");
    expect(html).toContain("Orbita");
    expect(html).toContain("Valovi");
    expect(html).toContain("3:35");
    expect(html).toContain('href="/artists/m1"');
    expect(html).toContain('href="/albums/1"');
  });

  it("prikazuje prosjek, Like te ocjene i recenzije pjesme", () => {
    odgovor.trenutni = { data: pjesmaSAlbumom, isLoading: false };
    const html = prikazi();

    expect(html).toContain("4.5 ★ · 2 ratings");
    expect(html).toContain("Liked");
    expect(html).toContain("Ratings &amp; reviews");
    expect(html).toContain("No reviews yet.");
  });

  it("za pjesmu bez albuma prikazuje Single i nema poveznice na album", () => {
    odgovor.trenutni = {
      data: { ...pjesmaSAlbumom, sifAlbum: null, album: null },
      isLoading: false,
    };
    const html = prikazi();

    expect(html).toContain("Single");
    expect(html).not.toContain("/albums/");
  });

  it("prikazuje poruku dok se pjesma učitava", () => {
    odgovor.trenutni = { data: undefined, isLoading: true };

    expect(prikazi()).toContain("Loading song...");
  });

  it.each([404, 400])(
    "za grešku %i prikazuje „Song not found.”",
    (statusCode) => {
      odgovor.trenutni = {
        data: undefined,
        isLoading: false,
        error: { statusCode },
      };

      expect(prikazi()).toContain("Song not found.");
    },
  );

  it("za drugu grešku prikazuje opću poruku", () => {
    odgovor.trenutni = {
      data: undefined,
      isLoading: false,
      error: { statusCode: 500 },
    };

    expect(prikazi()).toContain("Something went wrong");
  });
});
