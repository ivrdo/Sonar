// OPERACIJE ONBOARDINGA (F-004): odabir žanrova i izvođača pri prvoj prijavi
import { HttpError } from "wasp/server";
import type {
  DohvatiIzvodjaceZaOdabir,
  DohvatiZanrove,
  ZavrsiOnboarding,
} from "wasp/server/operations";
import { NIJE_ZANR } from "../landing/queries";
import { provjeriMjesto, zahtijevaAktivnog, zaBazu } from "./operations";
import {
  jeSifreOznaka,
  provjeriOnboarding,
  type UnosOnboardinga,
} from "./pravila";

const BROJ_ZANROVA = 20;
const BROJ_IZVODJACA = 24;

function procitajPojam(pojam: unknown): string {
  if (typeof pojam !== "string" || pojam.length > 100) {
    throw new HttpError(400, "Neispravan pojam pretrage.");
  }
  return pojam.trim();
}

export type ZanrZaOdabir = { sifOznaka: number; nazOznaka: string };

// Žanrovi s najviše izvođača u katalogu; uz pojam samo oni čiji ga naziv sadrži
export const dohvatiZanrove: DohvatiZanrove<
  { pojam: string },
  ZanrZaOdabir[]
> = async (args, context) => {
  zahtijevaAktivnog(context.user);
  const pojam = procitajPojam(args?.pojam);
  return context.entities.Oznaka.findMany({
    where: {
      tip: "ZANR",
      nazOznaka: {
        contains: pojam,
        mode: "insensitive",
        notIn: [...NIJE_ZANR],
      },
      izvodjaci: { some: { izvodjac: { stanjeDohvata: "DOHVACEN" } } },
    },
    select: { sifOznaka: true, nazOznaka: true },
    orderBy: [{ izvodjaci: { _count: "desc" } }, { nazOznaka: "asc" }],
    take: BROJ_ZANROVA,
  });
};

export type IzvodjacZaOdabir = { mbid: string; nazIzvodjaca: string };

/*
    Uz pojam: pretraga cijelog kataloga po nazivu.
    Bez pojma: izvođači koji najbolje odgovaraju odabranim žanrovima (zbroj težina oznaka),
    a ako žanrovi nisu odabrani, najpopularniji.
*/
export const dohvatiIzvodjaceZaOdabir: DohvatiIzvodjaceZaOdabir<
  { pojam: string; sifOznake: number[] },
  IzvodjacZaOdabir[]
> = async (args, context) => {
  zahtijevaAktivnog(context.user);
  const pojam = procitajPojam(args?.pojam);
  const sifOznake = args.sifOznake;
  if (!jeSifreOznaka(sifOznake)) {
    throw new HttpError(400, "Neispravan popis žanrova.");
  }
  const select = { mbid: true, nazIzvodjaca: true };

  if (pojam === "" && sifOznake.length > 0) {
    const grupe = await context.entities.IzvodjacOznaka.groupBy({
      by: ["mbid"],
      where: {
        sifOznaka: { in: sifOznake },
        izvodjac: { stanjeDohvata: "DOHVACEN" },
      },
      orderBy: [{ _sum: { tezina: "desc" } }, { mbid: "asc" }],
      take: BROJ_IZVODJACA,
    });
    const mbidovi = grupe.map((g) => g.mbid);
    const izvodjaci = await context.entities.Izvodjac.findMany({
      where: { mbid: { in: mbidovi } },
      select,
    });
    // findMany ne čuva redoslijed iz "in", pa ga vraćamo po težini
    return izvodjaci.sort(
      (a, b) => mbidovi.indexOf(a.mbid) - mbidovi.indexOf(b.mbid),
    );
  }

  return context.entities.Izvodjac.findMany({
    where: {
      stanjeDohvata: "DOHVACEN",
      nazIzvodjaca: { contains: pojam, mode: "insensitive" },
    },
    select,
    orderBy: [{ popularnost: "desc" }, { mbid: "asc" }],
    take: BROJ_IZVODJACA,
  });
};

// Sprema odabir i postavke te označava onboarding završenim, pa se više ne prikazuje.
// Isto se poziva i kad ga korisnik preskoči, samo s onim što je dotad odabrao.
export const zavrsiOnboarding: ZavrsiOnboarding<UnosOnboardinga, void> = async (
  args,
  context,
) => {
  const { id } = zahtijevaAktivnog(context.user);

  const greska = provjeriOnboarding(args ?? {});
  if (greska) throw new HttpError(400, greska);

  const { sifOznake, mbidovi, sifMjesto, maxUdaljenostKm } = args;
  const [brojZanrova, brojIzvodjaca] = await Promise.all([
    context.entities.Oznaka.count({
      where: { sifOznaka: { in: sifOznake }, tip: "ZANR" },
    }),
    context.entities.Izvodjac.count({
      where: { mbid: { in: mbidovi }, stanjeDohvata: "DOHVACEN" },
    }),
    provjeriMjesto(context.entities.Mjesto, sifMjesto),
  ]);
  if (brojZanrova !== sifOznake.length) {
    throw new HttpError(400, "Odabrani žanr ne postoji.");
  }
  if (brojIzvodjaca !== mbidovi.length) {
    throw new HttpError(400, "Odabrani izvođač ne postoji.");
  }

  await context.entities.Korisnik.update({
    where: { id },
    data: {
      odabraneOznake: { set: sifOznake.map((sifOznaka) => ({ sifOznaka })) },
      odabraniIzvodjaci: { set: mbidovi.map((mbid) => ({ mbid })) },
      sifMjesto,
      maxUdaljenostKm,
      postavkeObavijesti: zaBazu(args.postavkeObavijesti),
      onboardingZavrsen: true,
    },
  });
};
