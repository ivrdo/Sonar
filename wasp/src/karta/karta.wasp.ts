import { type Spec, query } from "@wasp.sh/spec";
import { dohvatiKartu } from "./queries" with { type: "ref" };

export const kartaSpec: Spec = [
  query(dohvatiKartu, {
    entities: ["MjestoKoncerta", "Mjesto", "Koncert", "Izvodjac"],
  }),
];
