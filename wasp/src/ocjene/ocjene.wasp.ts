import { type Spec, action, query } from "@wasp.sh/spec";
import {
  dohvatiOcjene,
  dohvatiRecenzije,
  dohvatiSazetkeStavki,
  objaviRecenziju,
  obrisiOcjenu,
  obrisiRecenziju,
  postaviSvidja,
  spremiOcjenu,
} from "./operations" with { type: "ref" };

// Wasp nakon akcije sam osvježava queryje s kojima akcija dijeli entitete
export const ocjeneSpec: Spec = [
  query(dohvatiOcjene, { entities: ["Ocjena", "Svidja"] }),
  query(dohvatiSazetkeStavki, { entities: ["Ocjena", "Svidja"] }),
  query(dohvatiRecenzije, { entities: ["Recenzija", "Ocjena"] }),
  action(spremiOcjenu, { entities: ["Ocjena", "Stavka"] }),
  action(postaviSvidja, { entities: ["Svidja", "Stavka"] }),
  action(objaviRecenziju, { entities: ["Recenzija", "Stavka"] }),
  action(obrisiOcjenu, { entities: ["Ocjena"] }),
  action(obrisiRecenziju, { entities: ["Recenzija"] }),
];
