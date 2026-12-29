import { type Spec, action, page, query, route } from "@wasp.sh/spec";
import {
  dohvatiKorisnike,
  promijeniUlogu,
  deaktivirajRacun,
  dohvatiPraviloSuspenzije,
  postaviPraviloSuspenzije,
} from "./operations" with { type: "ref" };
import { AdminPage } from "./AdminPage" with { type: "ref" };

export const adminSpec: Spec = [
  route("AdminRoute", "/admin", page(AdminPage, { authRequired: true })),
  query(dohvatiKorisnike, { entities: ["Korisnik"] }),
  action(promijeniUlogu, { entities: ["Korisnik"] }),
  action(deaktivirajRacun, { entities: ["Korisnik"] }),
  query(dohvatiPraviloSuspenzije, { entities: ["PraviloSustava"] }),
  action(postaviPraviloSuspenzije, { entities: ["PraviloSustava"] }),
];
