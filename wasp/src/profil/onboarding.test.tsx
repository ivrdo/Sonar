// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Umjesto poslužitelja: prijava, ponuda i akcija zadaju se u svakom testu
const lazno = vi.hoisted(() => ({
  user: null as {
    nazKorisnik: string;
    status: string;
    onboardingZavrsen: boolean;
  } | null,
  zavrsiOnboarding: vi.fn(),
  upitIzvodjaca: vi.fn(),
}));

vi.mock("wasp/client/auth", () => ({
  useAuth: () => ({ data: lazno.user, isLoading: false }),
  logout: vi.fn(),
}));

vi.mock("wasp/client/router", async () => ({
  Link: (await import("react-router")).Link,
}));

vi.mock("wasp/client/operations", () => ({
  zavrsiOnboarding: lazno.zavrsiOnboarding,
  dohvatiZanrove: "dohvatiZanrove",
  dohvatiIzvodjaceZaOdabir: "dohvatiIzvodjaceZaOdabir",
  dohvatiGradove: "dohvatiGradove",
  useQuery: (query: string, args: { pojam: string }) => {
    if (query === "dohvatiIzvodjaceZaOdabir") lazno.upitIzvodjaca(args);
    const podaci: Record<string, unknown[]> = {
      // Pretraga vraća samo žanrove koji sadrže pojam
      dohvatiZanrove: [
        { sifOznaka: 1, nazOznaka: "rock" },
        { sifOznaka: 2, nazOznaka: "jazz" },
      ].filter((z) => z.nazOznaka.includes(args?.pojam)),
      dohvatiIzvodjaceZaOdabir: [{ mbid: "a", nazIzvodjaca: "Orbita" }],
      dohvatiGradove: [{ sifMjesto: 1, nazMjesto: "Zagreb" }],
    };
    return { data: podaci[query], isLoading: false, error: null };
  },
}));

import { App } from "../App";
import { OnboardingPage } from "./OnboardingPage";

const prikazi = (adresa = "/onboarding") =>
  render(
    <MemoryRouter initialEntries={[adresa]}>
      <Routes>
        <Route element={<App />}>
          <Route path="/" element={<p>Početna</p>} />
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

const klikni = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  window.scrollTo = vi.fn();
  lazno.zavrsiOnboarding.mockResolvedValue(undefined);
  lazno.user = {
    nazKorisnik: "Ana",
    status: "AKTIVAN",
    onboardingZavrsen: false,
  };
});
afterEach(cleanup);

describe("preusmjeravanje na onboarding", () => {
  it("novi korisnik s početne ide na onboarding, bez navigacije", () => {
    prikazi("/");
    expect(screen.getByText("What do you listen to?")).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it.each([
    ["neprijavljeni", null],
    ["postojeći", { status: "AKTIVAN", onboardingZavrsen: true }],
    ["suspendirani", { status: "SUSPENDIRAN", onboardingZavrsen: false }],
  ])("%s korisnik ostaje na početnoj", (_opis, user) => {
    lazno.user = user && { nazKorisnik: "Ana", ...user };
    prikazi("/");
    expect(screen.getByText("Početna")).toBeTruthy();
  });

  it("tko je završio, s /onboarding ide na početnu", () => {
    lazno.user!.onboardingZavrsen = true;
    prikazi();
    expect(screen.getByText("Početna")).toBeTruthy();
  });
});

describe("OnboardingPage", () => {
  it("prolazi tri koraka i sprema sav odabir", async () => {
    prikazi();
    klikni("rock");
    expect(screen.getByRole("status").textContent).toBe("1 selected");
    klikni("Continue");

    expect(document.activeElement?.textContent).toBe("Pick a few artists");
    expect(lazno.upitIzvodjaca).toHaveBeenLastCalledWith({
      pojam: "",
      sifOznake: [1],
    });
    klikni("Orbita");
    klikni("Continue");

    fireEvent.change(screen.getByLabelText("City"), { target: { value: "1" } });
    fireEvent.change(screen.getByRole("slider"), { target: { value: "100" } });
    fireEvent.click(screen.getByLabelText("Email"));
    klikni("Start exploring");

    await waitFor(() =>
      expect(lazno.zavrsiOnboarding).toHaveBeenCalledExactlyOnceWith({
        sifOznake: [1],
        mbidovi: ["a"],
        sifMjesto: 1,
        maxUdaljenostKm: 100,
        postavkeObavijesti: { uAplikaciji: true, email: true },
      }),
    );
  });

  it("Back čuva odabir, a ponovni klik ga uklanja", () => {
    prikazi();
    klikni("jazz");
    klikni("Continue");
    klikni("Back");
    const jazz = screen.getByRole("button", { name: "jazz" });
    expect(jazz.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(jazz);
    expect(screen.getByRole("status").textContent).toBe("0 selected");
  });

  it("odabrani žanr ostaje vidljiv i kad ga pretraga ne vraća", async () => {
    prikazi();
    klikni("rock");
    fireEvent.change(screen.getByLabelText("Search genres"), {
      target: { value: "xyz" },
    });
    expect(await screen.findByText("No matches in the catalog.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "rock" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "jazz" })).toBeNull();
  });

  it("Skip setup odmah završava onboarding, bez odabira", async () => {
    prikazi();
    klikni("Skip setup");
    await waitFor(() =>
      expect(lazno.zavrsiOnboarding).toHaveBeenCalledExactlyOnceWith({
        sifOznake: [],
        mbidovi: [],
        sifMjesto: null,
        maxUdaljenostKm: 50,
        postavkeObavijesti: { uAplikaciji: true, email: false },
      }),
    );
  });

  it("kad spremanje ne uspije, prikazuje poruku i može se ponoviti", async () => {
    lazno.zavrsiOnboarding.mockRejectedValue({ statusCode: 500 });
    prikazi();
    klikni("rock");
    klikni("Skip setup");
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Something went wrong. Please try again.",
    );
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Skip setup" })
        .disabled,
    ).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("1 selected");
  });
});
