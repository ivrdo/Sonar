import { describe, expect, it } from "vitest";
import {
  brojUklonjenihSadrzaja,
  jeSuspenzijaObvezna,
  opisZapisa,
  opisZapisaSuspenzije,
  procitajPraviloSuspenzije,
  provjeriPrijavu,
  provjeriRazlogOdluke,
  sljedeceStanje,
  tekstRazloga,
} from "./pravila";

const PODNOSITELJ = 7; // sifKorisnik korisnika koji prijavljuje
const AUTOR = 9; // sifKorisnik autora prijavljenog sadržaja
const PRAVILO = { brojUklonjenihDoSuspenzije: 3, trajanjeSuspenzijeDana: 7 }; // vrijednosti iz seeda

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

describe("brojUklonjenihSadrzaja", () => {
  it("broji različite sadržaje, ne retke prijava", () => {
    expect(
      brojUklonjenihSadrzaja([
        { sifRecenzija: 1, sifPrijavljeni: null },
        { sifRecenzija: 1, sifPrijavljeni: null }, // ista recenzija zatvorena u više prijava
        { sifRecenzija: 2, sifPrijavljeni: null },
        { sifRecenzija: null, sifPrijavljeni: AUTOR }, // prijavljeni profil
      ]),
    ).toBe(3);
  });
});

describe("procitajPraviloSuspenzije", () => {
  it("čita broj i trajanje iz retka pravila", () => {
    expect(
      procitajPraviloSuspenzije({
        brojUklonjenihDoSuspenzije: 5,
        trajanjeSuspenzijeDana: 14,
      }),
    ).toEqual({ brojUklonjenihDoSuspenzije: 5, trajanjeSuspenzijeDana: 14 });
  });

  it("bez retka pravila vraća zadane vrijednosti", () => {
    expect(procitajPraviloSuspenzije(null)).toEqual(PRAVILO);
  });
});

describe("jeSuspenzijaObvezna", () => {
  it("prije praga račun ostaje aktivan", () => {
    expect(jeSuspenzijaObvezna(2, PRAVILO)).toBe(false);
  });

  it("na pragu račun se suspendira", () => {
    expect(jeSuspenzijaObvezna(3, PRAVILO)).toBe(true);
  });

  it("iznad praga račun se suspendira", () => {
    expect(jeSuspenzijaObvezna(4, PRAVILO)).toBe(true);
  });
});

describe("opisZapisaSuspenzije", () => {
  it("navodi broj uklonjenih sadržaja i postavke pravila", () => {
    const opis = opisZapisaSuspenzije(3, PRAVILO);
    expect(opis).toContain("nakon 3.");
    expect(opis).toContain("trajanje 7 dana");
  });
});
