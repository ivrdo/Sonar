import { type Spec, page, query, route } from "@wasp.sh/spec";
import { dohvatiAlbum } from "./queries" with { type: "ref" };
import { AlbumPage } from "../pages/AlbumPage" with { type: "ref" };

export const katalogSpec: Spec = [
  query(dohvatiAlbum, { entities: ["Album", "Izvodjac", "Pjesma"] }),
  route("AlbumRoute", "/albums/:id", page(AlbumPage)),
];
