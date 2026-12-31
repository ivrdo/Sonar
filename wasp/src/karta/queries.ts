import type { DohvatiKartu } from "wasp/server/operations";
import { parsirajKoordinate } from "./koordinate";
import type { MjestoNaKarti } from "./types";

export const dohvatiKartu: DohvatiKartu<void, MjestoNaKarti[]> = async (
  _args,
  context,
) => {
  const mjesta = await context.entities.MjestoKoncerta.findMany({
    include: {
      mjesto: true,
      koncerti: {
        // samo najavljeni budući koncerti, isto pravilo kao na landingu
        where: {
          stanje: { in: ["POTVRDEN", "OTVORENE_PRIJAVE"] },
          datumVrijeme: { gte: new Date() },
        },
        orderBy: { datumVrijeme: "asc" },
        include: { izvodjaci: true },
      },
    },
    orderBy: { nazMjestoKoncerta: "asc" },
  });

  return mjesta.map((m) => ({
    id: m.sifMjestoKoncerta,
    name: m.nazMjestoKoncerta,
    address: m.adresaMjestoKoncerta,
    city: m.mjesto.nazMjesto,
    position: parsirajKoordinate(m.koordinate),
    concerts: m.koncerti.map((k) => ({
      id: k.sifKoncert,
      title: k.izvodjaci.map((i) => i.nazIzvodjaca).join(" + "),
      startsAt: k.datumVrijeme,
    })),
  }));
};
