import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StanjeZahtjeva } from "./StanjeZahtjeva";

// Waspov Link zamijenimo običnim <a>
vi.mock("wasp/client/router", () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Link: ({ to, params, children, ...rest }: any) => (
    <a href={to.replace(":id", String(params.id))} {...rest}>
      {children}
    </a>
  ),
}));

describe("StanjeZahtjeva", () => {
  it("U_OBRADI: javlja da dohvat traje", () => {
    const html = renderToStaticMarkup(
      <StanjeZahtjeva stanje="U_OBRADI" mbid="abc" />,
    );
    expect(html).toContain("Fetching albums, songs and tags");
  });

  it("U_OBRADI predugo: traži da korisnik kasnije ponovno pretraži", () => {
    const html = renderToStaticMarkup(
      <StanjeZahtjeva stanje="U_OBRADI" mbid="abc" predugo />,
    );
    expect(html).toContain("taking longer than usual");
    expect(html).not.toContain("Fetching albums");
  });

  it("DOHVACEN: nudi poveznicu na stranicu izvođača", () => {
    const html = renderToStaticMarkup(
      <StanjeZahtjeva stanje="DOHVACEN" mbid="abc" />,
    );
    expect(html).toContain("Added to the catalogue");
    expect(html).toContain('href="/artists/abc"');
  });

  it("NEUSPJELO: prikazuje poruku i gumb za ponovni pokušaj", () => {
    const html = renderToStaticMarkup(
      <StanjeZahtjeva stanje="NEUSPJELO" mbid="abc" onPonovi={() => {}} />,
    );
    expect(html).toContain("Fetching failed");
    expect(html).toContain("Try again");
  });

  it("NEUSPJELO bez onPonovi: nema gumba", () => {
    const html = renderToStaticMarkup(
      <StanjeZahtjeva stanje="NEUSPJELO" mbid="abc" />,
    );
    expect(html).not.toContain("Try again");
  });
});
