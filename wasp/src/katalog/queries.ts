import { HttpError } from "wasp/server";
import type { DohvatiAlbum } from "wasp/server/operations";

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
