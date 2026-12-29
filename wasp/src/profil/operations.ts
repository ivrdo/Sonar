// OPERACIJE PROFILA (F-003)
// Korisnik vidi i mijenja samo svoj profil: šifra se uzima iz prijave, nikad iz argumenata.
import { HttpError } from "wasp/server";
import type {
  DohvatiGradove,
  DohvatiMojProfil,
  SpremiProfil,
} from "wasp/server/operations";
import type { AuthUser } from "wasp/auth";
import type { Prisma } from "@prisma/client";
import {
  procitajPostavke,
  provjeriProfil,
  type PostavkeObavijesti,
  type UnosProfila,
} from "./pravila";

export function zahtijevaAktivnog(user: AuthUser | null | undefined): AuthUser {
  if (!user) throw new HttpError(401, "Morate biti prijavljeni.");
  if (user.status !== "AKTIVAN") {
    throw new HttpError(403, "Vaš račun nema pravo na ovu radnju.");
  }
  return user;
}

// null znači da mjesto nije odabrano, a odabrano mora postojati
export async function provjeriMjesto(
  Mjesto: Prisma.MjestoDelegate,
  sifMjesto: number | null,
): Promise<void> {
  if (sifMjesto === null) return;
  const mjesto = await Mjesto.findUnique({
    where: { sifMjesto },
    select: { sifMjesto: true },
  });
  if (!mjesto) throw new HttpError(400, "Mjesto stanovanja ne postoji.");
}

// Samo poznata polja, da klijent u JSON ne može upisati bilo što
export function zaBazu({ uAplikaciji, email }: PostavkeObavijesti) {
  return { uAplikaciji, email };
}

export type Grad = { sifMjesto: number; nazMjesto: string };

export type MojProfil = {
  nazKorisnik: string;
  email: string | null;
  opis: string | null;
  mjesto: Grad | null;
  maxUdaljenostKm: number;
  postavkeObavijesti: PostavkeObavijesti;
};

export const dohvatiMojProfil: DohvatiMojProfil<void, MojProfil> = async (
  _args,
  context,
) => {
  const { id } = zahtijevaAktivnog(context.user);
  const korisnik = await context.entities.Korisnik.findUniqueOrThrow({
    where: { id },
    select: {
      nazKorisnik: true,
      email: true,
      opis: true,
      mjesto: { select: { sifMjesto: true, nazMjesto: true } },
      maxUdaljenostKm: true,
      postavkeObavijesti: true,
    },
  });
  return {
    ...korisnik,
    postavkeObavijesti: procitajPostavke(korisnik.postavkeObavijesti),
  };
};

// Gradovi iz kataloga, za odabir mjesta stanovanja
export const dohvatiGradove: DohvatiGradove<void, Grad[]> = async (
  _args,
  context,
) =>
  context.entities.Mjesto.findMany({
    select: { sifMjesto: true, nazMjesto: true },
    orderBy: { nazMjesto: "asc" },
  });

export const spremiProfil: SpremiProfil<UnosProfila, void> = async (
  args,
  context,
) => {
  const { id } = zahtijevaAktivnog(context.user);

  const [greska] = Object.values(provjeriProfil(args ?? {}));
  if (greska) throw new HttpError(400, greska);

  const { sifMjesto, maxUdaljenostKm, postavkeObavijesti } = args;
  await provjeriMjesto(context.entities.Mjesto, sifMjesto);

  await context.entities.Korisnik.update({
    where: { id },
    data: {
      nazKorisnik: args.nazKorisnik.trim(),
      opis: args.opis.trim() || null,
      sifMjesto,
      maxUdaljenostKm,
      postavkeObavijesti: zaBazu(postavkeObavijesti),
    },
  });
};
