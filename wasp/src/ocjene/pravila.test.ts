import { describe, expect, it } from "vitest";
import {
  jeOcjena,
  NAJVECA_DULJINA_RECENZIJE,
  provjeriRecenziju,
  sazmiOcjene,
} from "./pravila";

describe("jeOcjena", () => {
  it("prihvaća cijele brojeve od 1 do 5", () => {
    expect([1, 2, 3, 4, 5].every(jeOcjena)).toBe(true);
  });

  it("odbija sve izvan raspona, decimale i druge tipove", () => {
    for (const v of [0, 6, -1, 4.5, NaN, "5", null, undefined]) {
      expect(jeOcjena(v)).toBe(false);
    }
  });
});

describe("provjeriRecenziju", () => {
  it("odbija praznu i predugu recenziju", () => {
    expect(provjeriRecenziju("")).not.toBeNull();
    expect(
      provjeriRecenziju("a".repeat(NAJVECA_DULJINA_RECENZIJE + 1)),
    ).not.toBeNull();
  });

  it("prihvaća tekst do najveće duljine", () => {
    expect(provjeriRecenziju("Odličan album.")).toBeNull();
    expect(provjeriRecenziju("a".repeat(NAJVECA_DULJINA_RECENZIJE))).toBeNull();
  });
});

describe("sazmiOcjene", () => {
  it("računa prosjek, broj i raspodjelu", () => {
    expect(
      sazmiOcjene([
        { ocjena: 5, broj: 3 },
        { ocjena: 2, broj: 1 },
      ]),
    ).toEqual({ prosjek: 4.25, broj: 4, raspodjela: [0, 1, 0, 0, 3] });
  });

  it("bez ocjena nema prosjeka", () => {
    expect(sazmiOcjene([])).toEqual({
      prosjek: null,
      broj: 0,
      raspodjela: [0, 0, 0, 0, 0],
    });
  });
});
