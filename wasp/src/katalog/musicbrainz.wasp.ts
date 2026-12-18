import { type Spec, action } from "@wasp.sh/spec";
import { pretraziMusicBrainz } from "./zahtjevi" with { type: "ref" };

export const musicbrainzSpec: Spec = [
  action(pretraziMusicBrainz, { entities: ["Izvodjac"] }),
];
