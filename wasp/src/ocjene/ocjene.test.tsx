// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Umjesto poslužitelja: prijava, podaci i akcije zadaju se u svakom testu
const lazno = vi.hoisted(() => ({
  user: null as { id: number } | null,
  mojTekst: null as string | null,
  mojaOcjena: null as number | null,
  moja: false, // je li prikazana recenzija moja
  spremiOcjenu: vi.fn(),
  postaviSvidja: vi.fn(),
  objaviRecenziju: vi.fn(),
  obrisiOcjenu: vi.fn(),
  obrisiRecenziju: vi.fn(),
  prijaviSadrzaj: vi.fn(),
}));

vi.mock("wasp/client/auth", () => ({
  useAuth: () => ({ data: lazno.user, isLoading: false }),
}));

vi.mock("wasp/client/router", async () => ({
  Link: (await import("react-router")).Link,
}));

vi.mock("wasp/client/operations", () => ({
  spremiOcjenu: lazno.spremiOcjenu,
  postaviSvidja: lazno.postaviSvidja,
  objaviRecenziju: lazno.objaviRecenziju,
  obrisiOcjenu: lazno.obrisiOcjenu,
  obrisiRecenziju: lazno.obrisiRecenziju,
  prijaviSadrzaj: lazno.prijaviSadrzaj,
  dohvatiOcjene: "dohvatiOcjene",
  dohvatiRecenzije: "dohvatiRecenzije",
  useQuery: (query: string) => ({
    isLoading: false,
    data:
      query === "dohvatiOcjene"
        ? {
            prosjek: 4.5,
            broj: 2,
            raspodjela: [0, 0, 0, 1, 1],
            mojaOcjena: lazno.mojaOcjena,
            svidja: false,
          }
        : {
            ukupno: 1,
            mojTekst: lazno.mojTekst,
            recenzije: [
              {
                sifRecenzija: 1,
                tekst: "<b>Odličan</b> album",
                datum: new Date("2026-12-20T12:00:00Z"),
                autor: "Ana K.",
                ocjena: 5,
                moja: lazno.moja,
              },
            ],
          },
  }),
}));

import { GumbSvidja } from "./GumbSvidja";
import { OcjeneIRecenzije } from "./OcjeneIRecenzije";

const prikazi = (element: React.ReactNode) =>
  render(<MemoryRouter>{element}</MemoryRouter>);

beforeEach(() => {
  vi.resetAllMocks();
  lazno.user = { id: 1 };
  lazno.mojTekst = null;
  lazno.mojaOcjena = null;
  lazno.moja = false;
});
afterEach(cleanup);

describe("OcjeneIRecenzije", () => {
  it("neprijavljenom prikazuje ocjene i recenzije te poveznicu na prijavu", () => {
    lazno.user = null;
    prikazi(<OcjeneIRecenzije sifStavka={7} />);

    expect(screen.getByText("4.5")).toBeTruthy();
    expect(screen.getByText("Ana K.")).toBeTruthy();
    // tekst recenzije nikad se ne tumači kao HTML
    expect(screen.getByText("<b>Odličan</b> album")).toBeTruthy();
    expect(
      screen.getByText("Sign in to rate and review").getAttribute("href"),
    ).toBe("/login");
    expect(screen.queryByLabelText("Rate 4 out of 5")).toBeNull();
  });

  it("klik na zvjezdicu sprema ocjenu", async () => {
    prikazi(<OcjeneIRecenzije sifStavka={7} />);
    fireEvent.click(screen.getByLabelText("Rate 4 out of 5"));

    await waitFor(() =>
      expect(lazno.spremiOcjenu).toHaveBeenCalledWith({
        sifStavka: 7,
        ocjena: 4,
      }),
    );
  });

  it("praznu recenziju ne šalje, a ispravnu šalje i zatvara obrazac", async () => {
    prikazi(<OcjeneIRecenzije sifStavka={7} />);
    fireEvent.click(screen.getByText("Write a review"));
    const polje = screen.getByLabelText("Your review");

    fireEvent.change(polje, { target: { value: "   " } });
    fireEvent.click(screen.getByText("Publish review"));
    expect(screen.getByRole("alert").textContent).toContain("can't be empty");
    expect(lazno.objaviRecenziju).not.toHaveBeenCalled();

    fireEvent.change(polje, { target: { value: "Super." } });
    fireEvent.click(screen.getByText("Publish review"));
    await waitFor(() =>
      expect(screen.queryByLabelText("Your review")).toBeNull(),
    );
    expect(lazno.objaviRecenziju).toHaveBeenCalledWith({
      sifStavka: 7,
      tekst: "Super.",
    });
  });

  it("ako objava ne uspije, prikazuje grešku i čuva tekst", async () => {
    lazno.mojTekst = "Stari tekst";
    lazno.objaviRecenziju.mockRejectedValue({ statusCode: 403 });
    prikazi(<OcjeneIRecenzije sifStavka={7} />);
    fireEvent.click(screen.getByText("Edit your review"));
    fireEvent.click(screen.getByText("Publish review"));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Your account can't do this.",
    );
    expect(
      (screen.getByLabelText("Your review") as HTMLTextAreaElement).value,
    ).toBe("Stari tekst");
  });

  it("prijavljenu recenziju ne može urediti, a tekst ostaje u obrascu", async () => {
    lazno.mojTekst = "Stari tekst";
    lazno.objaviRecenziju.mockRejectedValue({ statusCode: 409 });
    prikazi(<OcjeneIRecenzije sifStavka={7} />);
    fireEvent.click(screen.getByText("Edit your review"));
    fireEvent.click(screen.getByText("Publish review"));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "You can't edit or delete it",
    );
    expect(
      (screen.getByLabelText("Your review") as HTMLTextAreaElement).value,
    ).toBe("Stari tekst");
  });

  it("tuđu recenziju može prijaviti moderatoru", async () => {
    prikazi(<OcjeneIRecenzije sifStavka={7} />);
    fireEvent.click(screen.getByText("Report"));
    fireEvent.click(screen.getByLabelText("Other"));
    fireEvent.click(screen.getByText("Send report"));

    expect(await screen.findByText(/A moderator will review it/)).toBeTruthy();
    expect(lazno.prijaviSadrzaj).toHaveBeenCalledWith(
      expect.objectContaining({ sifRecenzija: 1, razlog: "Other" }),
    );
  });

  it("uz vlastitu recenziju i bez prijave u sustav nema gumba Report", () => {
    lazno.moja = true;
    prikazi(<OcjeneIRecenzije sifStavka={7} />);
    expect(screen.getByText(/Ana K\./)).toBeTruthy();
    expect(screen.queryByText("Report")).toBeNull();
    cleanup();

    lazno.moja = false;
    lazno.user = null;
    prikazi(<OcjeneIRecenzije sifStavka={7} />);
    expect(screen.getByText("Ana K.")).toBeTruthy();
    expect(screen.queryByText("Report")).toBeNull();
  });

  it("bez vlastite ocjene i recenzije nema gumba za brisanje", () => {
    prikazi(<OcjeneIRecenzije sifStavka={7} />);

    expect(screen.queryByText("Remove rating")).toBeNull();
    expect(screen.queryByText("Delete review")).toBeNull();
  });

  it("Remove rating briše ocjenu", async () => {
    lazno.mojaOcjena = 4;
    prikazi(<OcjeneIRecenzije sifStavka={7} />);
    fireEvent.click(screen.getByText("Remove rating"));

    await waitFor(() =>
      expect(lazno.obrisiOcjenu).toHaveBeenCalledWith({ sifStavka: 7 }),
    );
    expect(lazno.spremiOcjenu).not.toHaveBeenCalled();
  });

  it("recenziju briše tek nakon potvrde, a odbijanje objašnjava", async () => {
    lazno.mojTekst = "Moj tekst";
    lazno.obrisiRecenziju.mockRejectedValue({ statusCode: 409 });
    prikazi(<OcjeneIRecenzije sifStavka={7} />);

    fireEvent.click(screen.getByText("Delete review"));
    fireEvent.click(screen.getByText("Keep it"));
    fireEvent.click(screen.getByText("Delete review"));
    expect(lazno.obrisiRecenziju).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Yes, delete"));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "This review was reported",
    );
    expect(lazno.obrisiRecenziju).toHaveBeenCalledWith({ sifStavka: 7 });
  });
});

describe("GumbSvidja", () => {
  it("prijavljenom sprema suprotno stanje", async () => {
    prikazi(<GumbSvidja sifStavka={7} svidja={true} />);
    fireEvent.click(screen.getByText("Liked"));

    await waitFor(() =>
      expect(lazno.postaviSvidja).toHaveBeenCalledWith({
        sifStavka: 7,
        svidja: false,
      }),
    );
  });

  it("neprijavljenom ne šalje ništa", () => {
    lazno.user = null;
    prikazi(<GumbSvidja sifStavka={7} svidja={false} samoIkona />);
    fireEvent.click(screen.getByLabelText("Like song"));

    expect(lazno.postaviSvidja).not.toHaveBeenCalled();
  });
});
