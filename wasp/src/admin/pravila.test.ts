import { describe, expect, it } from "vitest";
import {
  podaciZaUlogu,
  adminProvjeriDeaktivaciju,
  adminProvjeriPromjenuUloge,
  provjeriPraviloSuspenzije,
} from "./pravila";

const ADMIN = 1;
const korisnik = { sifra: 2, status: "AKTIVAN" };

describe("provjeriPromjenuUloge", () => {
  it("dopušta dodjelu uloge moderatora", () => {
    expect(adminProvjeriPromjenuUloge(ADMIN, korisnik, "MODERATOR")).toBeNull();
  });

  it("odbija promjenu vlastite uloge", () => {
    expect(
      adminProvjeriPromjenuUloge(
        ADMIN,
        { ...korisnik, sifra: ADMIN },
        "SLUSATELJ",
      ),
    ).toBe("Nije dozvoljeno mijenjati vlastitu ulogu.");
  });

  it("odbija dodjeljivanje nepostojeće uloge", () => {
    expect(
      adminProvjeriPromjenuUloge(ADMIN, korisnik, "GOSPODAR SVEMIRA"),
    ).toBe("Ovo nije uloga koju administrator može dodijeliti za korisnika!");
  });

  it("odbija dodjeljivanje uloge koju ne smije dodijeliti", () => {
    expect(adminProvjeriPromjenuUloge(ADMIN, korisnik, "IZVODJAC")).toBe(
      "Ovo nije uloga koju administrator može dodijeliti za korisnika!",
    );
  });

  describe("podaciZaUlogu", () => {
    it("briše vezu na izvođača i mjesto", () => {
      expect(podaciZaUlogu("SLUSATELJ")).toEqual({
        uloga: "SLUSATELJ",
        zastupaMbid: null,
        upravljaSifMjestoKoncerta: null,
      });
    });
  });

  describe("provjeriDeaktivaciju", () => {
    it("odbija deaktivaciju vlastitog računa", () => {
      expect(
        adminProvjeriDeaktivaciju(ADMIN, { ...korisnik, sifra: ADMIN }),
      ).toBe("Administrator ne smije samog sebe deaktivirati.");
    });
  });
});

describe("provjeriPraviloSuspenzije", () => {
  it("prihvaća pozitivne cijele brojeve, i upisane kao tekst", () => {
    expect(provjeriPraviloSuspenzije(3, 7)).toBeNull();
    expect(provjeriPraviloSuspenzije("4", "14")).toBeNull();
  });

  it("odbija broj uklonjenih sadržaja koji nije pozitivan cijeli broj", () => {
    expect(provjeriPraviloSuspenzije(0, 7)).toBe(
      "Broj uklonjenih sadržaja mora biti pozitivan cijeli broj.",
    );
    expect(provjeriPraviloSuspenzije(-2, 7)).not.toBeNull();
    expect(provjeriPraviloSuspenzije(2.5, 7)).not.toBeNull();
    expect(provjeriPraviloSuspenzije("tri", 7)).not.toBeNull();
    expect(provjeriPraviloSuspenzije(undefined, 7)).not.toBeNull();
  });

  it("odbija trajanje koje nije pozitivan cijeli broj dana", () => {
    expect(provjeriPraviloSuspenzije(3, 0)).toBe(
      "Trajanje suspenzije mora biti pozitivan cijeli broj dana.",
    );
    expect(provjeriPraviloSuspenzije(3, -7)).not.toBeNull();
    expect(provjeriPraviloSuspenzije(3, 1.5)).not.toBeNull();
  });
});
