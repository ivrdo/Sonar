import { type Spec, page, query, route } from "@wasp.sh/spec";
import { dohvatiAlbum, dohvatiPjesmu } from "./queries" with { type: "ref" };
import { AlbumPage } from "../pages/AlbumPage" with { type: "ref" };
import { SongPage } from "../pages/SongPage" with { type: "ref" };

export const katalogSpec: Spec = [
  query(dohvatiAlbum, { entities: ["Album", "Izvodjac", "Pjesma"] }),
  route("AlbumRoute", "/albums/:id", page(AlbumPage)),
  query(dohvatiPjesmu, { entities: ["Pjesma", "Izvodjac", "Album"] }),
  route("SongRoute", "/songs/:id", page(SongPage)),
];
