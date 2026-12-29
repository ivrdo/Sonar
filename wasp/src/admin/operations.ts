// OPERACIJE ADMINISTRACIJE (F-043, F-045). Sve smije samo administrator.
import { HttpError, prisma } from "wasp/server";
import type {
  DeaktivirajRacun,
  DohvatiKorisnike,
  DohvatiPraviloSuspenzije,
  PostaviPraviloSuspenzije,
  PromijeniUlogu,
} from "wasp/server/operations";
import type { Korisnik, PraviloSustava } from "wasp/entities";
import type { KorisnikUloga } from "@prisma/client";
import { zahtijevaUloge } from "../auth/uloge";
import {
  podaciZaUlogu,
  adminProvjeriDeaktivaciju,
  adminProvjeriPromjenuUloge,
  provjeriPraviloSuspenzije,
} from "./pravila";

// Redak koji stranica dobiva: samo stupci koje prikazuje.
// id = sifKorisnik (Wasp traži da se ključ korisnika zove id; schema.prisma ga mapira na stupac sifKorisnik).
export type KorisnikRed = Pick<
  Korisnik,
  "id" | "nazKorisnik" | "email" | "uloga" | "status"
>;

// sifKorisnik iz preglednika: mora biti pozitivan cijeli broj
function procitajSif(vrijednost: unknown): number {
  const sif = Number(vrijednost);
  if (!Number.isInteger(sif) || sif <= 0) {
    throw new HttpError(400, "Neispravan id korisnika.");
  }
  return sif;
}

type DohvatiKorisnikeArgs = { upit?: string }; // upit = tekst iz polja za pretragu

export const dohvatiKorisnike: DohvatiKorisnike<
  DohvatiKorisnikeArgs,
  KorisnikRed[]
> = async (args, context) => {
  zahtijevaUloge(context.user, ["ADMINISTRATOR"]);

  const upit = args?.upit?.trim();
  return prisma.korisnik.findMany({
    where: {
      status: { not: "OBRISAN" },
      ...(upit
        ? {
            OR: [
              { nazKorisnik: { contains: upit, mode: "insensitive" } },
              { email: { contains: upit, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      nazKorisnik: true,
      email: true,
      uloga: true,
      status: true,
    },
    orderBy: { id: "asc" },
    take: 100,
  });
};

// sifKorisnik = korisnik kojemu se mijenja uloga, uloga = nova uloga
type PromijeniUloguArgs = { sifKorisnik: number; uloga: KorisnikUloga };

export const promijeniUlogu: PromijeniUlogu<PromijeniUloguArgs> = async (
  args,
  context,
) => {
  const admin = zahtijevaUloge(context.user, ["ADMINISTRATOR"]);
  const sifKorisnik = procitajSif(args?.sifKorisnik);

  // cilj = korisnik na kojem administrator radi
  const cilj = await prisma.korisnik.findUnique({
    where: { id: sifKorisnik },
    select: { id: true, status: true },
  });

  if (!cilj) {
    throw new HttpError(404, "Korisnik nije pronađen.");
  }

  const greska = adminProvjeriPromjenuUloge(
    admin.id,
    { sifra: cilj.id, status: cilj.status },
    args.uloga,
  );
  if (greska) {
    throw new HttpError(400, greska);
  }

  await prisma.korisnik.update({
    where: { id: cilj.id },
    data: podaciZaUlogu(args.uloga),
  });
};

// sifKorisnik = korisnik čiji se račun deaktivira
type DeaktivirajRacunArgs = { sifKorisnik: number };

export const deaktivirajRacun: DeaktivirajRacun<DeaktivirajRacunArgs> = async (
  args,
  context,
) => {
  const admin = zahtijevaUloge(context.user, ["ADMINISTRATOR"]);
  const sifKorisnik = procitajSif(args?.sifKorisnik);

  // cilj = korisnik na kojem administrator radi
  const cilj = await prisma.korisnik.findUnique({
    where: { id: sifKorisnik },
    select: { id: true, status: true },
  });
  if (!cilj) {
    throw new HttpError(404, "Korisnik nije pronađen.");
  }

  const greska = adminProvjeriDeaktivaciju(admin.id, {
    sifra: cilj.id,
    status: cilj.status,
  });
  if (greska) {
    throw new HttpError(400, greska);
  }

  // status računa i brisanje sesija zajedno: korisnik je odmah odjavljen
  await prisma.$transaction([
    prisma.korisnik.update({
      where: { id: cilj.id },
      data: { status: "DEAKTIVIRAN" },
    }),
    prisma.session.deleteMany({ where: { auth: { userId: cilj.id } } }),
  ]);
};

// Pravilo suspenzije (F-044). Postoji jedan redak; ako ga nema (baza bez seeda),
// akcija ga stvara. Nove vrijednosti vrijede od sljedeće provjere suspenzije.
export const dohvatiPraviloSuspenzije: DohvatiPraviloSuspenzije<
  void,
  PraviloSustava | null
> = async (_args, context) => {
  zahtijevaUloge(context.user, ["ADMINISTRATOR"]);
  return prisma.praviloSustava.findFirst();
};

// broj = uklonjeni sadržaji koji okidaju suspenziju, trajanje = trajanje suspenzije u danima
type PostaviPraviloSuspenzijeArgs = { broj: number; trajanje: number };

export const postaviPraviloSuspenzije: PostaviPraviloSuspenzije<
  PostaviPraviloSuspenzijeArgs
> = async (args, context) => {
  zahtijevaUloge(context.user, ["ADMINISTRATOR"]);

  const greska = provjeriPraviloSuspenzije(args?.broj, args?.trajanje);
  if (greska) {
    throw new HttpError(400, greska);
  }

  const podaci = {
    brojUklonjenihDoSuspenzije: Number(args.broj),
    trajanjeSuspenzijeDana: Number(args.trajanje),
  };
  const redak = await prisma.praviloSustava.findFirst();
  if (redak) {
    await prisma.praviloSustava.update({
      where: { sifPravilo: redak.sifPravilo },
      data: podaci,
    });
  } else {
    await prisma.praviloSustava.create({ data: podaci });
  }
};
