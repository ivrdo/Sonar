// OPERACIJE OCJENA, OZNAKE "SVIĐA MI SE" I RECENZIJA (F-012, F-013)
/*
    Sve se veže na Stavku, pa iste operacije vrijede za izvođača, album i pjesmu.
    Čitanje je javno, a mijenjati smije svaki prijavljeni korisnik s aktivnim računom.
*/
import { HttpError } from "wasp/server";
import type {
  DohvatiOcjene,
  DohvatiRecenzije,
  DohvatiSazetkeStavki,
  ObjaviRecenziju,
  ObrisiOcjenu,
  ObrisiRecenziju,
  PostaviSvidja,
  SpremiOcjenu,
} from "wasp/server/operations";
import type { AuthUser } from "wasp/auth";
import type { Prisma } from "@prisma/client";
import {
  jeOcjena,
  NAJVISE_RECENZIJA,
  NAJVISE_STAVKI,
  provjeriRecenziju,
  sazmiOcjene,
  type SazetakOcjena,
} from "./pravila";

// ─── Provjere ───────────────────────────────────────────────────────────────

function procitajSifStavka(vrijednost: unknown): number {
  if (!Number.isInteger(vrijednost) || (vrijednost as number) <= 0) {
    throw new HttpError(400, "Neispravna šifra stavke.");
  }
  return vrijednost as number;
}

function zahtijevaAktivnog(user: AuthUser | null | undefined): AuthUser {
  if (!user) throw new HttpError(401, "Morate biti prijavljeni.");
  if (user.status !== "AKTIVAN") {
    throw new HttpError(403, "Vaš račun nema pravo na ovu radnju.");
  }
  return user;
}

// Stavka mora postojati i ne smije biti koncert (u bazi to čuvaju i okidači)
async function provjeriStavku(
  Stavka: Prisma.StavkaDelegate,
  sifStavka: number,
): Promise<void> {
  const stavka = await Stavka.findUnique({
    where: { sifStavka },
    select: { tip: true },
  });
  if (!stavka) throw new HttpError(404, "Stavka nije pronađena.");
  if (stavka.tip === "KONCERT") {
    throw new HttpError(400, "Koncert se ne može ocijeniti ni recenzirati.");
  }
}

// ─── Upiti ──────────────────────────────────────────────────────────────────

export type OcjeneStavke = SazetakOcjena & {
  mojaOcjena: number | null;
  svidja: boolean; // je li je trenutni korisnik označio sa "sviđa mi se"
};

export const dohvatiOcjene: DohvatiOcjene<
  { sifStavka: number },
  OcjeneStavke
> = async (args, context) => {
  const sifStavka = procitajSifStavka(args?.sifStavka);
  const kljuc = context.user
    ? { sifKorisnik_sifStavka: { sifKorisnik: context.user.id, sifStavka } }
    : null;

  const [grupe, moja, mojeSvidja] = await Promise.all([
    context.entities.Ocjena.groupBy({
      by: ["ocjena"],
      where: { sifStavka },
      _count: { _all: true },
    }),
    kljuc ? context.entities.Ocjena.findUnique({ where: kljuc }) : null,
    kljuc ? context.entities.Svidja.findUnique({ where: kljuc }) : null,
  ]);

  return {
    ...sazmiOcjene(
      grupe.map((g) => ({ ocjena: g.ocjena, broj: g._count._all })),
    ),
    mojaOcjena: moja?.ocjena ?? null,
    svidja: mojeSvidja !== null,
  };
};

export type SazetakStavke = {
  sifStavka: number;
  prosjek: number | null;
  svidja: boolean;
};

// Prosjek i "sviđa mi se" za više stavki odjednom (popis pjesama), da svaki red ne šalje svoj upit
export const dohvatiSazetkeStavki: DohvatiSazetkeStavki<
  { sifStavke: number[] },
  SazetakStavke[]
> = async (args, context) => {
  if (
    !Array.isArray(args?.sifStavke) ||
    args.sifStavke.length > NAJVISE_STAVKI
  ) {
    throw new HttpError(400, "Neispravan popis stavki.");
  }
  const sifStavke = args.sifStavke.map(procitajSifStavka);

  const [prosjeci, mojeSvidja] = await Promise.all([
    context.entities.Ocjena.groupBy({
      by: ["sifStavka"],
      where: { sifStavka: { in: sifStavke } },
      _avg: { ocjena: true },
    }),
    context.user
      ? context.entities.Svidja.findMany({
          where: { sifKorisnik: context.user.id, sifStavka: { in: sifStavke } },
          select: { sifStavka: true },
        })
      : [],
  ]);
  const prosjek = new Map(prosjeci.map((p) => [p.sifStavka, p._avg.ocjena]));
  const svidja = new Set(mojeSvidja.map((s) => s.sifStavka));

  return sifStavke.map((sifStavka) => ({
    sifStavka,
    prosjek: prosjek.get(sifStavka) ?? null,
    svidja: svidja.has(sifStavka),
  }));
};

export type RecenzijaStavke = {
  sifRecenzija: number; // treba ga i gumb za prijavu sadržaja (F-029)
  tekst: string;
  datum: Date;
  autor: string; // samo ime: e-pošta i ostali podaci autora ne šalju se klijentu
  ocjena: number | null; // ocjena koju je autor dao istoj stavci
  moja: boolean;
};

export type RecenzijeStavke = {
  ukupno: number;
  recenzije: RecenzijaStavke[]; // najnovije prve
  mojTekst: string | null; // tekst moje recenzije, za uređivanje
};

export const dohvatiRecenzije: DohvatiRecenzije<
  { sifStavka: number; koliko: number },
  RecenzijeStavke
> = async (args, context) => {
  const sifStavka = procitajSifStavka(args?.sifStavka);
  if (!Number.isInteger(args.koliko) || args.koliko < 1) {
    throw new HttpError(400, "Neispravan broj recenzija.");
  }
  // Uklonjene recenzije (moderacija) ne vidi nitko
  const where = { sifStavka, stanje: "VIDLJIVA" as const };

  const [ukupno, redci, moja] = await Promise.all([
    context.entities.Recenzija.count({ where }),
    context.entities.Recenzija.findMany({
      where,
      orderBy: [{ datum: "desc" }, { sifRecenzija: "desc" }],
      take: Math.min(args.koliko, NAJVISE_RECENZIJA),
      select: {
        sifRecenzija: true,
        sifKorisnik: true,
        tekst: true,
        datum: true,
        autor: { select: { nazKorisnik: true } },
      },
    }),
    context.user
      ? context.entities.Recenzija.findFirst({
          where: { ...where, sifKorisnik: context.user.id },
          select: { tekst: true },
        })
      : null,
  ]);

  const ocjeneAutora = await context.entities.Ocjena.findMany({
    where: { sifStavka, sifKorisnik: { in: redci.map((r) => r.sifKorisnik) } },
    select: { sifKorisnik: true, ocjena: true },
  });
  const ocjena = new Map(ocjeneAutora.map((o) => [o.sifKorisnik, o.ocjena]));

  return {
    ukupno,
    recenzije: redci.map((r) => ({
      sifRecenzija: r.sifRecenzija,
      tekst: r.tekst,
      datum: r.datum,
      autor: r.autor.nazKorisnik,
      ocjena: ocjena.get(r.sifKorisnik) ?? null,
      moja: r.sifKorisnik === context.user?.id,
    })),
    mojTekst: moja?.tekst ?? null,
  };
};

// ─── Akcije ─────────────────────────────────────────────────────────────────

export const spremiOcjenu: SpremiOcjenu<
  { sifStavka: number; ocjena: number },
  void
> = async (args, context) => {
  const { id: sifKorisnik } = zahtijevaAktivnog(context.user);
  const sifStavka = procitajSifStavka(args?.sifStavka);
  const ocjena = args.ocjena;
  if (!jeOcjena(ocjena)) {
    throw new HttpError(400, "Ocjena mora biti cijeli broj od 1 do 5.");
  }
  await provjeriStavku(context.entities.Stavka, sifStavka);

  // Ponovna ocjena mijenja prethodnu: ključ tablice je (sifKorisnik, sifStavka)
  await context.entities.Ocjena.upsert({
    where: { sifKorisnik_sifStavka: { sifKorisnik, sifStavka } },
    create: { sifKorisnik, sifStavka, ocjena },
    update: { ocjena, datum: new Date() },
  });
};

// Klijent šalje željeno stanje, a ne "prebaci", pa dvostruki klik ne može dati krivi ishod
export const postaviSvidja: PostaviSvidja<
  { sifStavka: number; svidja: boolean },
  void
> = async (args, context) => {
  const { id: sifKorisnik } = zahtijevaAktivnog(context.user);
  const sifStavka = procitajSifStavka(args?.sifStavka);
  if (typeof args.svidja !== "boolean") {
    throw new HttpError(400, "Neispravna oznaka.");
  }
  await provjeriStavku(context.entities.Stavka, sifStavka);

  if (args.svidja) {
    await context.entities.Svidja.createMany({
      data: [{ sifKorisnik, sifStavka }],
      skipDuplicates: true,
    });
  } else {
    await context.entities.Svidja.deleteMany({
      where: { sifKorisnik, sifStavka },
    });
  }
};

// Prijavljena recenzija ne smije se ni urediti ni obrisati dok moderator ne odluči:
// inače bi autor mogao ukloniti sporni tekst prije nego što ga moderator vidi.
const BEZ_OTVORENE_PRIJAVE = {
  prijave: { none: { stanje: { in: ["PRIJAVLJENO", "U_OBRADI"] } } },
} satisfies Prisma.RecenzijaWhereInput;

export const objaviRecenziju: ObjaviRecenziju<
  { sifStavka: number; tekst: string },
  void
> = async (args, context) => {
  const { id: sifKorisnik } = zahtijevaAktivnog(context.user);
  const sifStavka = procitajSifStavka(args?.sifStavka);
  const tekst = typeof args.tekst === "string" ? args.tekst.trim() : "";
  const greska = provjeriRecenziju(tekst);
  if (greska) throw new HttpError(400, greska);
  await provjeriStavku(context.entities.Stavka, sifStavka);

  // Korisnik ima najviše jednu vidljivu recenziju stavke: ako postoji, mijenja joj se tekst.
  // Recenzija koju je moderator uklonio ne dira se i ostaje uklonjena.
  const where = { sifKorisnik, sifStavka, stanje: "VIDLJIVA" as const };
  // Vraća false ako vidljive recenzije nema
  const promijeniPostojecu = async (): Promise<boolean> => {
    const { count } = await context.entities.Recenzija.updateMany({
      where: { ...where, ...BEZ_OTVORENE_PRIJAVE },
      data: { tekst, datum: new Date() },
    });
    if (count > 0) return true;
    if ((await context.entities.Recenzija.count({ where })) > 0) {
      throw new HttpError(
        409,
        "Prijavljena recenzija ne može se urediti dok moderator ne odluči.",
      );
    }
    return false;
  };

  if (await promijeniPostojecu()) return;
  try {
    await context.entities.Recenzija.create({
      data: { sifKorisnik, sifStavka, tekst },
    });
  } catch (e) {
    // istodobni zahtjev ju je upravo stvorio (indeks uq_vidljiva_recenzija)
    if ((e as { code?: string }).code !== "P2002") throw e;
    // ako je u međuvremenu nestala, ništa nije spremljeno pa korisnik mora pokušati ponovno
    if (!(await promijeniPostojecu())) {
      throw new HttpError(503, "Recenzija nije spremljena. Pokušajte ponovno.");
    }
  }
};

// Brisanje nepostojeće ocjene ili recenzije nije greška: ishod je isti
export const obrisiOcjenu: ObrisiOcjenu<{ sifStavka: number }, void> = async (
  args,
  context,
) => {
  const { id: sifKorisnik } = zahtijevaAktivnog(context.user);
  const sifStavka = procitajSifStavka(args?.sifStavka);
  await context.entities.Ocjena.deleteMany({
    where: { sifKorisnik, sifStavka },
  });
};

// Briše vlastitu vidljivu recenziju, osim dok je prijavljena i čeka odluku moderatora:
// s recenzijom se brišu i njezine prijave, pa bi se brisanjem mogla izbjeći moderacija.
export const obrisiRecenziju: ObrisiRecenziju<
  { sifStavka: number },
  void
> = async (args, context) => {
  const { id: sifKorisnik } = zahtijevaAktivnog(context.user);
  const sifStavka = procitajSifStavka(args?.sifStavka);
  const where = { sifKorisnik, sifStavka, stanje: "VIDLJIVA" as const };

  const { count } = await context.entities.Recenzija.deleteMany({
    where: { ...where, ...BEZ_OTVORENE_PRIJAVE },
  });
  if (count === 0 && (await context.entities.Recenzija.count({ where })) > 0) {
    throw new HttpError(
      409,
      "Prijavljena recenzija ne može se obrisati dok moderator ne odluči.",
    );
  }
};
