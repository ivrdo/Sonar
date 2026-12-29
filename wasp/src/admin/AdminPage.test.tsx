// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Umjesto poslužitelja: korisnici, pravilo i akcije zadaju se u svakom testu
const lazno = vi.hoisted(() => ({
  user: { id: 1, uloga: "ADMINISTRATOR" },
  korisnici: [] as Array<{
    id: number;
    nazKorisnik: string;
    email: string;
    uloga: string;
    status: string;
  }>,
  pravilo: null as {
    brojUklonjenihDoSuspenzije: number;
    trajanjeSuspenzijeDana: number;
  } | null,
  postaviPraviloSuspenzije: vi.fn(),
}));

vi.mock("wasp/client/auth", () => ({
  useAuth: () => ({ data: lazno.user, isLoading: false }),
}));

vi.mock("wasp/client/operations", () => ({
  promijeniUlogu: vi.fn(),
  deaktivirajRacun: vi.fn(),
  postaviPraviloSuspenzije: lazno.postaviPraviloSuspenzije,
  dohvatiKorisnike: "dohvatiKorisnike",
  dohvatiPraviloSuspenzije: "dohvatiPraviloSuspenzije",
  useQuery: (upit: string) => ({
    isLoading: false,
    error: null,
    data: upit === "dohvatiKorisnike" ? lazno.korisnici : lazno.pravilo,
  }),
}));

import { AdminPage } from "./AdminPage";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

beforeEach(() => {
  lazno.user = { id: 1, uloga: "ADMINISTRATOR" };
  lazno.korisnici = [];
  lazno.pravilo = { brojUklonjenihDoSuspenzije: 3, trajanjeSuspenzijeDana: 7 };
});

describe("pravilo suspenzije na stranici administracije", () => {
  it("prikazuje trenutačno pravilo u poljima", () => {
    render(<AdminPage />);
    expect(
      (
        screen.getByLabelText(
          "Removed contents until suspension",
        ) as HTMLInputElement
      ).value,
    ).toBe("3");
    expect(
      (screen.getByLabelText("Suspension duration (days)") as HTMLInputElement)
        .value,
    ).toBe("7");
  });

  it("šalje upisane brojeve i potvrđuje spremanje", async () => {
    lazno.postaviPraviloSuspenzije.mockResolvedValue(undefined);
    render(<AdminPage />);
    fireEvent.change(
      screen.getByLabelText("Removed contents until suspension"),
      {
        target: { value: "5" },
      },
    );
    fireEvent.change(screen.getByLabelText("Suspension duration (days)"), {
      target: { value: "14" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save rule" }));
    const potvrda = await screen.findByRole("status");
    expect(potvrda.textContent).toContain("Rule saved");
    expect(lazno.postaviPraviloSuspenzije).toHaveBeenCalledWith({
      broj: 5,
      trajanje: 14,
    });
  });

  it("prikazuje poruku poslužitelja kad polje ostane prazno", async () => {
    lazno.postaviPraviloSuspenzije.mockRejectedValue(
      new Error("Broj uklonjenih sadržaja mora biti pozitivan cijeli broj."),
    );
    render(<AdminPage />);
    fireEvent.change(
      screen.getByLabelText("Removed contents until suspension"),
      {
        target: { value: "" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Save rule" }));
    await vi.waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain(
        "pozitivan cijeli broj",
      ),
    );
    expect(screen.queryByRole("status")).toBeNull();
  });
});
