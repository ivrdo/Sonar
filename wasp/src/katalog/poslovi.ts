// Pozadinski dohvat izvođača
import { prisma } from "wasp/server";
import type { DohvatiPodatkeIzvodjaca } from "wasp/server/jobs";
import {
  skupiPodatkeIzvodjaca,
  type PodaciIzvodjaca,
  ponoviPrivremeno,
} from "./podaciIzvodjaca";

// Vanjski podaci su već dohvaćeni, pa je ovo jedna kratka transakcija: ili se upiše sve ili ništa
async function upisiPodatke(mbid: string, podaci: PodaciIzvodjaca) {
  await prisma.$transaction(
    async (tx) => {
      // isti album ili ista snimka može već postojati kod drugog izvođača (mbid je jedinstven)
      const postojeciAlbumi = new Set(
        (
          await tx.album.findMany({
            where: { mbid: { in: podaci.albumi.map((a) => a.mbid) } },
            select: { mbid: true },
          })
        ).map((a) => a.mbid),
      );
      const postojeceSnimke = new Set(
        (
          await tx.pjesma.findMany({
            where: {
              mbid: {
                in: podaci.albumi.flatMap((a) => a.pjesme.map((p) => p.mbid)),
              },
            },
            select: { mbid: true },
          })
        ).map((p) => p.mbid),
      );

      for (const album of podaci.albumi) {
        if (postojeciAlbumi.has(album.mbid)) continue;
        const spremljen = await tx.album.create({
          data: {
            mbid: album.mbid,
            nazAlbum: album.naziv,
            godinaIzdanja: album.godina,
            izvodjac: { connect: { mbid } },
            stavka: { create: { tip: "ALBUM" } },
          },
        });
        for (const pjesma of album.pjesme) {
          if (postojeceSnimke.has(pjesma.mbid)) continue;
          postojeceSnimke.add(pjesma.mbid);
          await tx.pjesma.create({
            data: {
              mbid: pjesma.mbid,
              nazPjesma: pjesma.naziv,
              trajanje: pjesma.trajanje,
              album: { connect: { sifAlbum: spremljen.sifAlbum } },
              izvodjac: { connect: { mbid } },
              stavka: { create: { tip: "PJESMA" } },
            },
          });
        }
      }

      // sve oznake su žanrovi, kao pri početnom uvozu
      const nazivi = podaci.oznake.map((o) => o.naziv);
      if (nazivi.length > 0) {
        await tx.oznaka.createMany({
          data: nazivi.map((n) => ({ nazOznaka: n, tip: "ZANR" as const })),
          skipDuplicates: true,
        });
        const sifre = new Map(
          (
            await tx.oznaka.findMany({
              where: { tip: "ZANR", nazOznaka: { in: nazivi } },
            })
          ).map((o) => [o.nazOznaka, o.sifOznaka]),
        );
        await tx.izvodjacOznaka.createMany({
          data: podaci.oznake.flatMap((o) => {
            const sifOznaka = sifre.get(o.naziv);
            return sifOznaka === undefined
              ? []
              : [{ mbid, sifOznaka, tezina: o.tezina }];
          }),
          skipDuplicates: true,
        });
      }

      await tx.izvodjac.update({
        where: { mbid },
        data: { popularnost: podaci.popularnost, stanjeDohvata: "DOHVACEN" },
      });
    },
    { timeout: 30_000 },
  );
}

export const dohvatiPodatkeIzvodjaca: DohvatiPodatkeIzvodjaca<
  { mbid: string },
  { stanje: string }
> = async ({ mbid }, context) => {
  const izvodjac = await context.entities.Izvodjac.findUnique({
    where: { mbid },
  });
  // isti MBID se ne dohvaća dvaput: radimo samo ako je izvođač još u obradi
  if (!izvodjac || izvodjac.stanjeDohvata !== "U_OBRADI") {
    return { stanje: izvodjac?.stanjeDohvata ?? "NEPOSTOJI" };
  }

  try {
    const podaci = await ponoviPrivremeno(() => skupiPodatkeIzvodjaca(mbid));
    // const podaci = await skupiPodatkeIzvodjaca(mbid);
    await upisiPodatke(mbid, podaci);
    return { stanje: "DOHVACEN" };
  } catch (e) {
    console.error(
      `Dohvat izvođača ${mbid} nije uspio:`,
      e instanceof Error ? (e.stack ?? e.message) : "nepoznata greška",
    );
    await context.entities.Izvodjac.update({
      where: { mbid },
      data: { stanjeDohvata: "NEUSPJELO" },
    });
    return { stanje: "NEUSPJELO" };
  }
};
