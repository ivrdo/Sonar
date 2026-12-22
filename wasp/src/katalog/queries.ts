import { HttpError } from "wasp/server";
import type { DohvatiAlbum, DohvatiPjesmu } from "wasp/server/operations";

export const dohvatiAlbum: DohvatiAlbum<{ id: number }> = async (
  { id },
  context,
) => {
  if (!Number.isInteger(id)) {
    throw new HttpError(400, "ID albuma mora biti cijeli broj.");
  }
  const album = await context.entities.Album.findUnique({
    where: { sifAlbum: id },
    include: { izvodjac: true, pjesme: { orderBy: { sifPjesma: "asc" } } },
  });
  if (!album) throw new HttpError(404, "Album nije pronađen.");
  return album;
};

export const dohvatiPjesmu: DohvatiPjesmu<{ id: number }> = async (
  { id },
  context,
) => {
  if (!Number.isInteger(id)) {
    throw new HttpError(400, "ID pjesme mora biti cijeli broj.");
  }
  const pjesma = await context.entities.Pjesma.findUnique({
    where: { sifPjesma: id },
    include: { izvodjac: true, album: true },
  });
  if (!pjesma) throw new HttpError(404, "Pjesma nije pronađena.");
  return pjesma;
};
