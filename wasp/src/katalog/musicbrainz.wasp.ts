import { type Spec, action, job, query } from "@wasp.sh/spec";
import {
  dodajIzvodjaca,
  dohvatiStanjeZahtjeva,
  pretraziMusicBrainz,
} from "./zahtjevi" with { type: "ref" };
import { dohvatiPodatkeIzvodjaca } from "./poslovi" with { type: "ref" };

export const musicbrainzSpec: Spec = [
  action(pretraziMusicBrainz, { entities: ["Izvodjac"] }),
  action(dodajIzvodjaca, { entities: ["Izvodjac"] }),
  job(dohvatiPodatkeIzvodjaca, {
    executor: "PgBoss",
    entities: [
      "Izvodjac",
      "Album",
      "Pjesma",
      "Oznaka",
      "IzvodjacOznaka",
      "Stavka",
    ],
  }),
  query(dohvatiStanjeZahtjeva, { entities: ["Izvodjac"] }),
];
