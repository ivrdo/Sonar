//UPITI: prijave prijavljenog korisnika (stranica Tickets)

import { HttpError } from "wasp/server";
import type { DohvatiMojePrijave } from "wasp/server/operations";
import { mozeSeOtkazati } from "./pomocno";

export const dohvatiMojePrijave: DohvatiMojePrijave<void> = async (
  _args,
  context,
) => {
  if (!context.user) {
    throw new HttpError(401, "Za pregled ulaznica morate biti prijavljeni.");
  }

  //samo prijave trenutnog korisnika; QR kod vraćamo samo njemu
  const prijave = await context.entities.PrijavaNaKoncert.findMany({
    where: { sifKorisnik: context.user.id },
    select: {
      sifPrijavaNa: true,
      stanje: true,
      qrKod: true,
      koncert: {
        select: {
          sifKoncert: true,
          datumVrijeme: true,
          stanje: true,
          mjesto: {
            select: {
              nazMjestoKoncerta: true,
              mjesto: { select: { nazMjesto: true } },
            },
          },
          izvodjaci: {
            select: { mbid: true, nazIzvodjaca: true },
            orderBy: { popularnost: "desc" },
          },
        },
      },
    },
    orderBy: { koncert: { datumVrijeme: "asc" } },
  });

  return prijave.map((p) => ({
    sifPrijavaNa: p.sifPrijavaNa,
    stanje: p.stanje,
    qrKod: p.qrKod,
    koncert: p.koncert,
    mozeOtkazati: mozeSeOtkazati(p.stanje, p.koncert.datumVrijeme),
  }));
};
