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
import type { MojProfil } from "./operations";

// Umjesto poslužitelja: profil i akcije zadaju se u svakom testu
const lazno = vi.hoisted(() => ({
  profil: undefined as MojProfil | undefined,
  greska: null as { statusCode: number } | null,
  spremiProfil: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("wasp/client/auth", () => ({
  useAuth: () => ({ data: null, isLoading: false }),
  logout: lazno.logout,
}));

vi.mock("wasp/client/router", async () => ({
  Link: (await import("react-router")).Link,
}));

vi.mock("wasp/client/operations", () => ({
  spremiProfil: lazno.spremiProfil,
  dohvatiMojProfil: "dohvatiMojProfil",
  dohvatiGradove: "dohvatiGradove",
  useQuery: (query: string) =>
    query === "dohvatiMojProfil"
      ? { data: lazno.profil, isLoading: false, error: lazno.greska }
      : {
          data: [
            { sifMjesto: 2, nazMjesto: "Split" },
            { sifMjesto: 1, nazMjesto: "Zagreb" },
          ],
          isLoading: false,
          error: null,
        },
}));

import { EditProfilePage } from "./EditProfilePage";
import { ProfilePage } from "./ProfilePage";

const prikazi = (adresa: string) =>
  render(
    <MemoryRouter initialEntries={[adresa]}>
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/edit" element={<EditProfilePage />} />
      </Routes>
    </MemoryRouter>,
  );

const spremi = () =>
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

beforeEach(() => {
  vi.clearAllMocks();
  lazno.spremiProfil.mockResolvedValue(undefined);
  lazno.greska = null;
  lazno.profil = {
    nazKorisnik: "Ana K.",
    email: "ana@example.com",
    opis: "Volim koncerte.",
    mjesto: { sifMjesto: 1, nazMjesto: "Zagreb" },
    maxUdaljenostKm: 50,
    postavkeObavijesti: { uAplikaciji: true, email: false },
  };
});
afterEach(cleanup);

describe("ProfilePage", () => {
  it("prikazuje podatke profila i vodi na uređivanje", () => {
    prikazi("/profile");
    for (const tekst of ["Ana K.", "Zagreb", "Volim koncerte.", "50 km"]) {
      expect(screen.getByText(tekst)).toBeTruthy();
    }
    expect(screen.getByText("In the app")).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Edit profile" }));
    expect(screen.getByLabelText("Name or nickname")).toBeTruthy();
  });

  it("radi i za profil bez grada i opisa", () => {
    lazno.profil = { ...lazno.profil!, mjesto: null, opis: null };
    prikazi("/profile");
    expect(screen.getByText("No city added")).toBeTruthy();
  });

  it("odjavljuje korisnika, i kad se profil ne učita", () => {
    lazno.profil = undefined;
    lazno.greska = { statusCode: 500 };
    prikazi("/profile");
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(lazno.logout).toHaveBeenCalledOnce();
  });
});

describe("EditProfilePage", () => {
  it("sprema promjene i vraća na profil", async () => {
    prikazi("/profile/edit");
    fireEvent.change(screen.getByLabelText("Name or nickname"), {
      target: { value: "Ana" },
    });
    fireEvent.change(screen.getByLabelText("City"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("About you"), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByRole("slider"), { target: { value: "100" } });
    fireEvent.click(screen.getByLabelText("Email"));
    spremi();

    await screen.findByRole("link", { name: "Edit profile" });
    expect(lazno.spremiProfil).toHaveBeenCalledExactlyOnceWith({
      nazKorisnik: "Ana",
      opis: "",
      sifMjesto: 2,
      maxUdaljenostKm: 100,
      postavkeObavijesti: { uAplikaciji: true, email: true },
    });
  });

  it("grad se može ukloniti", async () => {
    prikazi("/profile/edit");
    fireEvent.change(screen.getByLabelText("City"), { target: { value: "" } });
    spremi();
    await waitFor(() =>
      expect(lazno.spremiProfil).toHaveBeenCalledWith(
        expect.objectContaining({ sifMjesto: null }),
      ),
    );
  });

  it("uz prazno ime prikazuje poruku ispod polja i ništa ne sprema", () => {
    prikazi("/profile/edit");
    const ime = screen.getByLabelText("Name or nickname");
    fireEvent.change(ime, { target: { value: "  " } });
    spremi();

    expect(screen.getByText("Name or nickname can't be empty.")).toBeTruthy();
    expect(ime.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(ime);
    expect(lazno.spremiProfil).not.toHaveBeenCalled();

    fireEvent.change(ime, { target: { value: "Ana" } });
    expect(screen.queryByText("Name or nickname can't be empty.")).toBeNull();
  });

  it("kad spremanje ne uspije, unos ostaje u obrascu", async () => {
    lazno.spremiProfil.mockRejectedValue({ statusCode: 500 });
    prikazi("/profile/edit");
    const ime = screen.getByLabelText("Name or nickname") as HTMLInputElement;
    fireEvent.change(ime, { target: { value: "Ana" } });
    spremi();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Something went wrong. Please try again.",
    );
    expect(ime.value).toBe("Ana");
  });
});
