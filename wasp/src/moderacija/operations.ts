// OPERACIJE MODERACIJE (F-029, F-030, F-032)
import { HttpError, prisma } from "wasp/server";
import type {
  DohvatiPrijave,
  DohvatiZapisnik,
  OdluciOPrijavi,
  PreuzmiPrijavu,
  PrijaviSadrzaj,
} from "wasp/server/operations";
import type {
  KorisnikUloga,
  PrijavaSadrzajaStanje,
  ZapisVrstaRadnje,
} from "@prisma/client";
import { zahtijevaUloge } from "../auth/uloge";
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

// Prijaviti sadržaj smije svaki prijavljeni korisnik s aktivnim računom
const SVE_ULOGE: KorisnikUloga[] = [
  "SLUSATELJ",
  "IZVODJAC",
  "UPRAVITELJ_MJESTA",
  "MODERATOR",
  "ADMINISTRATOR",
];
// Prijave obrađuju moderatori; administrator smije sve što i moderator
const MODERATORI: KorisnikUloga[] = ["MODERATOR", "ADMINISTRATOR"];
// Prijave koje još čekaju odluku
const OTVORENA_STANJA: PrijavaSadrzajaStanje[] = ["PRIJAVLJENO", "U_OBRADI"];

// Šifra iz preglednika (sifRecenzija, sifPrijavljeni, sifPrijava): mora biti pozitivan cijeli broj
function procitajSifru(vrijednost: unknown): number {
  const sifra = Number(vrijednost);
  if (!Number.isInteger(sifra) || sifra <= 0) {
    throw new HttpError(400, "Neispravna šifra.");
  }
  return sifra;
}

type PrijaviSadrzajArgs = {
  sifRecenzija?: number; // prijavljena recenzija, ili
  sifPrijavljeni?: number; // sifKorisnik vlasnika prijavljenog profila
  razlog: string; // jedan od RAZLOZI_PRIJAVE
  opis?: string; // neobavezan dodatni opis
};

export const prijaviSadrzaj: PrijaviSadrzaj<PrijaviSadrzajArgs> = async (
  args,
  context,
) => {
  const podnositelj = zahtijevaUloge(context.user, SVE_ULOGE);

  const imaRecenziju = args?.sifRecenzija !== undefined;
  const imaProfil = args?.sifPrijavljeni !== undefined;
  if (imaRecenziju === imaProfil) {
    throw new HttpError(
      400,
      "Prijava se odnosi na točno jednu recenziju ili jedan profil.",
    );
  }

  // Što je prijavljeno (jedno od dvoje je null) i tko je autor tog sadržaja
  let sifRecenzija: number | null = null;
  let sifPrijavljeni: number | null = null;
  let sifAutoraSadrzaja: number;

  if (imaRecenziju) {
    sifRecenzija = procitajSifru(args.sifRecenzija);
    const recenzija = await prisma.recenzija.findUnique({
      where: { sifRecenzija },
      select: { sifKorisnik: true, stanje: true },
    });
    if (!recenzija || recenzija.stanje === "UKLONJENA") {
      throw new HttpError(404, "Recenzija ne postoji ili je uklonjena.");
    }
    sifAutoraSadrzaja = recenzija.sifKorisnik;
  } else {
    sifPrijavljeni = procitajSifru(args.sifPrijavljeni);
    const vlasnik = await prisma.korisnik.findUnique({
      where: { id: sifPrijavljeni },
      select: { id: true, status: true },
    });
    if (!vlasnik || vlasnik.status === "OBRISAN") {
      throw new HttpError(404, "Profil ne postoji.");
    }
    sifAutoraSadrzaja = vlasnik.id;
  }

  const razlog = String(args.razlog ?? "");
  const opis = args.opis === undefined ? undefined : String(args.opis);
  const greska = provjeriPrijavu({
    sifPodnositelj: podnositelj.id,
    sifAutoraSadrzaja,
    razlog,
    opis,
  });
  if (greska) {
    throw new HttpError(400, greska);
  }

  // Isti korisnik ne prijavljuje isti sadržaj dvaput dok prijava čeka odluku
  const postojeca = await prisma.prijavaSadrzaja.findFirst({
    where: {
      sifPodnositelj: podnositelj.id,
      sifRecenzija,
      sifPrijavljeni,
      stanje: { in: OTVORENA_STANJA },
    },
    select: { sifPrijava: true },
  });
  if (postojeca) {
    throw new HttpError(409, "Ovaj sadržaj ste već prijavili.");
  }

  await prisma.prijavaSadrzaja.create({
    data: {
      sifPodnositelj: podnositelj.id,
      sifRecenzija,
      sifPrijavljeni,
      razlog: tekstRazloga(razlog, opis),
    },
  });
};

// Jedna otvorena prijava kako je vidi moderator. Za recenziju je prijavljeni null, za profil recenzija.
export type PrijavaZaModeratora = {
  sifPrijava: number;
  razlog: string; // razlog podnositelja
  stanje: PrijavaSadrzajaStanje;
  datum: Date;
  podnositelj: { nazKorisnik: string };
  recenzija: {
    sifRecenzija: number;
    tekst: string;
    autor: { id: number; nazKorisnik: string }; // id = sifKorisnik autora
  } | null;
  prijavljeni: { id: number; nazKorisnik: string; opis: string | null } | null; // vlasnik profila
};

export const dohvatiPrijave: DohvatiPrijave<
  void,
  PrijavaZaModeratora[]
> = async (_args, context) => {
  zahtijevaUloge(context.user, MODERATORI);

  return prisma.prijavaSadrzaja.findMany({
    where: { stanje: { in: OTVORENA_STANJA } },
    orderBy: { datum: "asc" }, // najstarije prijave prve
    select: {
      sifPrijava: true,
      razlog: true,
      stanje: true,
      datum: true,
      podnositelj: { select: { nazKorisnik: true } },
      recenzija: {
        select: {
          sifRecenzija: true,
          tekst: true,
          autor: { select: { id: true, nazKorisnik: true } },
        },
      },
      prijavljeni: { select: { id: true, nazKorisnik: true, opis: true } },
    },
  });
};

type PreuzmiPrijavuArgs = { sifPrijava: number };

export const preuzmiPrijavu: PreuzmiPrijavu<PreuzmiPrijavuArgs> = async (
  args,
  context,
) => {
  zahtijevaUloge(context.user, MODERATORI);
  const sifPrijava = procitajSifru(args?.sifPrijava);

  const prijava = await prisma.prijavaSadrzaja.findUnique({
    where: { sifPrijava },
    select: { stanje: true },
  });
  if (!prijava) {
    throw new HttpError(404, "Prijava nije pronađena.");
  }

  const novoStanje = sljedeceStanje(prijava.stanje, "PREUZMI");
  if (!novoStanje) {
    throw new HttpError(409, "Prijava je već preuzeta ili obrađena.");
  }

  // Uvjet na pročitano stanje: ako ju je drugi moderator upravo preuzeo, ništa se ne mijenja
  const { count } = await prisma.prijavaSadrzaja.updateMany({
    where: { sifPrijava, stanje: prijava.stanje },
    data: { stanje: novoStanje },
  });
  if (count === 0) {
    throw new HttpError(409, "Prijava je već preuzeta ili obrađena.");
  }
};

type OdluciOPrijaviArgs = {
  sifPrijava: number;
  odluka: "UKLONI" | "ODBACI"; // ukloniti sadržaj ili odbaciti prijavu
  razlogOdluke: string; // obavezan (F-030)
};

export const odluciOPrijavi: OdluciOPrijavi<OdluciOPrijaviArgs> = async (
  args,
  context,
) => {
  const moderator = zahtijevaUloge(context.user, MODERATORI);
  const sifPrijava = procitajSifru(args?.sifPrijava);
  const odluka = args?.odluka;
  if (odluka !== "UKLONI" && odluka !== "ODBACI") {
    throw new HttpError(400, "Nepoznata odluka.");
  }

  const razlogOdluke = String(args.razlogOdluke ?? "").trim();
  const greska = provjeriRazlogOdluke(razlogOdluke);
  if (greska) {
    throw new HttpError(400, greska);
  }

  const prijava = await prisma.prijavaSadrzaja.findUnique({
    where: { sifPrijava },
    select: {
      stanje: true,
      sifRecenzija: true,
      sifPrijavljeni: true,
      recenzija: { select: { sifKorisnik: true } },
    },
  });
  if (!prijava) {
    throw new HttpError(404, "Prijava nije pronađena.");
  }

  const novoStanje = sljedeceStanje(prijava.stanje, odluka);
  if (!novoStanje) {
    throw new HttpError(409, "Odluka je moguća samo za preuzetu prijavu.");
  }

  // Autor prijavljenog sadržaja: autor recenzije ili vlasnik profila
  const sifAutoraSadrzaja =
    prijava.recenzija?.sifKorisnik ?? prijava.sifPrijavljeni;
  if (sifAutoraSadrzaja === null) {
    throw new HttpError(500, "Prijava nema sadržaj.");
  }

  await prisma.$transaction(async (tx) => {
    // 1. odluka o ovoj prijavi; uvjet U_OBRADI sprječava dvostruku odluku
    const { count } = await tx.prijavaSadrzaja.updateMany({
      where: { sifPrijava, stanje: "U_OBRADI" },
      data: { stanje: novoStanje, razlogOdluke },
    });
    if (count === 0) {
      throw new HttpError(409, "Prijava je u međuvremenu obrađena.");
    }

    if (odluka === "UKLONI") {
      // 2. uklanjanje sadržaja: recenzija se skriva, a s profila se briše opis
      if (prijava.sifRecenzija !== null) {
        await tx.recenzija.update({
          where: { sifRecenzija: prijava.sifRecenzija },
          data: { stanje: "UKLONJENA" },
        });
      } else {
        await tx.korisnik.update({
          where: { id: sifAutoraSadrzaja },
          data: { opis: null },
        });
      }

      // 3. ostale otvorene prijave istog sadržaja zatvaraju se istom odlukom
      await tx.prijavaSadrzaja.updateMany({
        where: {
          sifPrijava: { not: sifPrijava },
          sifRecenzija: prijava.sifRecenzija,
          sifPrijavljeni: prijava.sifPrijavljeni,
          stanje: { in: OTVORENA_STANJA },
        },
        data: {
          stanje: "UKLONJENO",
          razlogOdluke: `Sadržaj je uklonjen u prijavi ${sifPrijava}.`,
        },
      });

      // Sprint 7 (F-031): automatska suspenzija autora s dovoljno uklonjenih sadržaja
      const pravilo = procitajPraviloSuspenzije(
        await tx.praviloSustava.findFirst(),
      );
      const brojUklonjenih = brojUklonjenihSadrzaja(
        await tx.prijavaSadrzaja.findMany({
          where: {
            stanje: "UKLONJENO",
            OR: [
              { recenzija: { sifKorisnik: sifAutoraSadrzaja } },
              { sifPrijavljeni: sifAutoraSadrzaja },
            ],
          },
          select: { sifRecenzija: true, sifPrijavljeni: true },
        }),
      );
      if (jeSuspenzijaObvezna(brojUklonjenih, pravilo)) {
        // Uvjet na AKTIVAN: suspendirani račun se ne suspendira ponovno, a deaktiviran i obrisan se ne mijenjaju
        const suspendiran = await tx.korisnik.updateMany({
          where: { id: sifAutoraSadrzaja, status: "AKTIVAN" },
          data: { status: "SUSPENDIRAN" },
        });
        if (suspendiran.count > 0) {
          await tx.zapis.create({
            data: {
              sifKorisnik: sifAutoraSadrzaja,
              vrstaRadnje: "SUSPENZIJA",
              opis: opisZapisaSuspenzije(brojUklonjenih, pravilo),
            },
          });
        }
      }
    }

    // 4. zapis u zapisnik (F-032)
    const vrstaRadnje: ZapisVrstaRadnje =
      odluka === "UKLONI" ? "UKLANJANJE_SADRZAJA" : "ODBACIVANJE_PRIJAVE";
    await tx.zapis.create({
      data: {
        sifKorisnik: moderator.id,
        vrstaRadnje,
        opis: opisZapisa({
          sifPrijava,
          vrstaSadrzaja: prijava.sifRecenzija !== null ? "recenzija" : "profil",
          sifSadrzaja: prijava.sifRecenzija ?? sifAutoraSadrzaja,
          sifAutoraSadrzaja,
          razlogOdluke,
        }),
      },
    });
  });
};

// Jedan zapis u zapisniku, kako ga vidi moderator
export type UnosZapisnika = {
  datumVrijemeZapis: Date;
  vrstaRadnje: ZapisVrstaRadnje;
  opis: string | null;
  korisnik: { nazKorisnik: string }; // moderator koji je odlučio
};

// Zadnjih 50 zapisa, najnoviji prvi. Samo čitanje: zapise ništa u aplikaciji ne mijenja ni ne briše.
export const dohvatiZapisnik: DohvatiZapisnik<void, UnosZapisnika[]> = async (
  _args,
  context,
) => {
  zahtijevaUloge(context.user, MODERATORI);

  return prisma.zapis.findMany({
    orderBy: { datumVrijemeZapis: "desc" },
    take: 50,
    select: {
      datumVrijemeZapis: true,
      vrstaRadnje: true,
      opis: true,
      korisnik: { select: { nazKorisnik: true } },
    },
  });
};
