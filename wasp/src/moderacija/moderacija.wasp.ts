import { type Spec, action, page, query, route } from "@wasp.sh/spec";
import {
  dohvatiPrijave,
  dohvatiZapisnik,
  odluciOPrijavi,
  preuzmiPrijavu,
  prijaviSadrzaj,
} from "./operations" with { type: "ref" };
import { ModerationPage } from "./ModerationPage" with { type: "ref" };

export const moderacijaSpec: Spec = [
  route(
    "ModerationRoute",
    "/moderation",
    page(ModerationPage, { authRequired: true }),
  ),
  query(dohvatiPrijave, {
    entities: ["PrijavaSadrzaja", "Recenzija", "Korisnik"],
  }),
  query(dohvatiZapisnik, { entities: ["Zapis"] }),
  action(prijaviSadrzaj, { entities: ["PrijavaSadrzaja"] }),
  action(preuzmiPrijavu, { entities: ["PrijavaSadrzaja"] }),
  action(odluciOPrijavi, {
    entities: ["PrijavaSadrzaja", "Recenzija", "Korisnik", "Zapis"],
  }),
];
