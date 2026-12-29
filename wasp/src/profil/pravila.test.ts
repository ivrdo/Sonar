import { describe, expect, it } from "vitest";
import {
  NAJVECA_DULJINA_IMENA,
  NAJVECA_DULJINA_OPISA,
  NAJVISE_ODABIRA,
  procitajPostavke,
  provjeriOnboarding,
  provjeriProfil,
} from "./pravila";

const ispravan = {
  nazKorisnik: "Ana K.",
  opis: "",
  sifMjesto: 1,
  maxUdaljenostKm: 50,
  postavkeObavijesti: { uAplikaciji: true, email: false },
};

describe("provjeriProfil", () => {
  it("prihvaća ispravan unos, i bez grada", () => {
    expect(provjeriProfil(ispravan)).toEqual({});
    expect(provjeriProfil({ ...ispravan, sifMjesto: null })).toEqual({});
  });

  it("prihvaća granične vrijednosti", () => {
    expect(
      provjeriProfil({
        ...ispravan,
        nazKorisnik: "a".repeat(NAJVECA_DULJINA_IMENA),
        opis: "a".repeat(NAJVECA_DULJINA_OPISA),
        maxUdaljenostKm: 10,
      }),
    ).toEqual({});
    expect(provjeriProfil({ ...ispravan, maxUdaljenostKm: 300 })).toEqual({});
  });

  it.each([
    ["nazKorisnik", "   "],
    ["nazKorisnik", "a".repeat(NAJVECA_DULJINA_IMENA + 1)],
    ["opis", "a".repeat(NAJVECA_DULJINA_OPISA + 1)],
    ["opis", null],
    ["sifMjesto", 0],
    ["sifMjesto", "1"],
    ["sifMjesto", undefined],
    ["maxUdaljenostKm", 9],
    ["maxUdaljenostKm", 301],
    ["maxUdaljenostKm", 50.5],
    ["postavkeObavijesti", { uAplikaciji: true }],
    ["postavkeObavijesti", null],
  ])("javlja grešku samo za polje %s (%j)", (polje, vrijednost) => {
    const greske = provjeriProfil({ ...ispravan, [polje]: vrijednost });
    expect(Object.keys(greske)).toEqual([polje]);
  });

  it("prazan zahtjev odbija bez rušenja", () => {
    expect(Object.keys(provjeriProfil({}))).toHaveLength(5);
  });
});

describe("procitajPostavke", () => {
  it("za prazan ili neispravan zapis vraća zadane postavke", () => {
    const zadane = { uAplikaciji: true, email: false };
    expect(procitajPostavke({})).toEqual(zadane);
    expect(procitajPostavke(null)).toEqual(zadane);
    expect(procitajPostavke({ email: "da" })).toEqual(zadane);
  });

  it("čuva odabir korisnika", () => {
    const odabir = { uAplikaciji: false, email: true };
    expect(procitajPostavke(odabir)).toEqual(odabir);
  });
});

describe("provjeriOnboarding", () => {
  const odabir = {
    sifOznake: [1, 2],
    mbidovi: ["a", "b"],
    sifMjesto: 1,
    maxUdaljenostKm: 50,
    postavkeObavijesti: { uAplikaciji: true, email: false },
  };

  it("prihvaća odabir, i kad je sve preskočeno", () => {
    expect(provjeriOnboarding(odabir)).toBeNull();
    expect(
      provjeriOnboarding({
        ...odabir,
        sifOznake: [],
        mbidovi: [],
        sifMjesto: null,
      }),
    ).toBeNull();
  });

  it.each([
    ["sifOznake", undefined],
    ["sifOznake", ["1"]],
    ["sifOznake", [1, 1]],
    ["sifOznake", Array.from({ length: NAJVISE_ODABIRA + 1 }, (_, i) => i + 1)],
    ["mbidovi", "a"],
    ["mbidovi", [""]],
    ["maxUdaljenostKm", 5],
  ])("odbija neispravno polje %s (%j)", (polje, vrijednost) => {
    expect(provjeriOnboarding({ ...odabir, [polje]: vrijednost })).toBeTruthy();
  });
});
