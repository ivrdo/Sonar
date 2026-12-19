import { describe, expect, it } from "vitest";
import {
  opisZapisa,
  provjeriPrijavu,
  provjeriRazlogOdluke,
  sljedeceStanje,
  tekstRazloga,
} from "./pravila";

const PODNOSITELJ = 7; // sifKorisnik korisnika koji prijavljuje
const AUTOR = 9; // sifKorisnik autora prijavljenog sadržaja

describe("provjeriPrijavu", () => {
  it("dopušta prijavu tuđeg sadržaja s odabranim razlogom", () => {
    expect(
      provjeriPrijavu({
        sifPodnositelj: PODNOSITELJ,
        sifAutoraSadrzaja: AUTOR,
        razlog: "Spam or advertising",
      }),
    ).toBeNull();
  });

  it("odbija prijavu vlastitog sadržaja", () => {
    expect(
      provjeriPrijavu({
        sifPodnositelj: PODNOSITELJ,
        sifAutoraSadrzaja: PODNOSITELJ,
        razlog: "Other",
      }),
    ).toBe("Ne možete prijaviti vlastiti sadržaj.");
  });

  it("odbija razlog koji nije na popisu", () => {
    expect(
      provjeriPrijavu({
        sifPodnositelj: PODNOSITELJ,
        sifAutoraSadrzaja: AUTOR,
        razlog: "Ne sviđa mi se",
      }),
    ).toBe("Odaberite razlog prijave.");
  });
});

describe("tekstRazloga", () => {
  it("dodaje opis iza razloga", () => {
    expect(tekstRazloga("Other", "  ružne riječi ")).toBe(
      "Other: ružne riječi",
    );
  });
});

describe("sljedeceStanje", () => {
  it("preuzimanje prijavljene prijave daje stanje u obradi", () => {
    expect(sljedeceStanje("PRIJAVLJENO", "PREUZMI")).toBe("U_OBRADI");
  });

  it("odluka prije preuzimanja nije dopuštena", () => {
    expect(sljedeceStanje("PRIJAVLJENO", "UKLONI")).toBeNull();
  });

  it("odbacivanje prijave u obradi daje stanje odbačeno", () => {
    expect(sljedeceStanje("U_OBRADI", "ODBACI")).toBe("ODBACENO");
  });
});

describe("provjeriRazlogOdluke", () => {
  it("odbija prazan razlog odluke", () => {
    expect(provjeriRazlogOdluke("   ")).toBe("Upišite razlog odluke.");
  });
});

describe("opisZapisa", () => {
  it("navodi prijavu, sadržaj i autora", () => {
    expect(
      opisZapisa({
        sifPrijava: 12,
        vrstaSadrzaja: "recenzija",
        sifSadrzaja: 45,
        sifAutoraSadrzaja: AUTOR,
        razlogOdluke: "uvredljivo",
      }),
    ).toBe("Prijava 12: recenzija 45, autor 9. Razlog: uvredljivo");
  });
});
