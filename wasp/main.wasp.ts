import { app, page, query, route, action } from "@wasp.sh/spec";
import { App } from "./src/App" with { type: "ref" };
import { LoginPage } from "./src/auth/email/LoginPage" with { type: "ref" };
import { MapPage } from "./src/pages/MapPage" with { type: "ref" };
import {
  pregledBaze,
  seedKatalog,
  seedSve,
} from "./src/seed/index" with { type: "ref" };
import { musicbrainzSpec } from "./src/katalog/musicbrainz.wasp";
import { landingSpec } from "./src/landing/landing.wasp";
import { searchSpec } from "./src/search/search.wasp";
import { adminSpec } from "./src/admin/admin.wasp"
import { moderacijaSpec } from "./src/moderacija/moderacija.wasp"
import { katalogSpec } from "./src/katalog/katalog.wasp";
import { ocjeneSpec } from "./src/ocjene/ocjene.wasp";
import { profilSpec } from "./src/profil/profil.wasp";
import { LandingPage } from "./src/pages/LandingPage" with { type: "ref" };
import { ConcertDetailPage } from "./src/pages/ConcertDetailPage" with { type: "ref" };
import {
  getConfig,
  userSignupFields,
} from "./src/auth/google" with { type: "ref" };
import { ArtistPage } from "./src/pages/ArtistPage" with { type: "ref" };
import { dohvatiIzvodjaca } from "./src/operations/izvodjacQueries" with { type: "ref" };
import { dohvatiKoncert } from "./src/operations/koncertQueries" with { type: "ref" };
import { prijaviNaKoncert } from "./src/operations/prijave" with { type: "ref" };
import { NotFoundPage } from "./src/pages/NotFoundPage" with { type: "ref" };
import { onBeforeLogin } from "./src/auth/provjeraRacuna" with { type: "ref" };
import { SearchPage } from "./src/pages/SearchPage" with { type: "ref" };
import { kartaSpec } from "./src/karta/karta.wasp";


export default app({
  name: "sonar",
  wasp: { version: "^0.26.0" },
  title: "sonar",
  head: ["<link rel='icon' href='/favicon.ico' />"],
  auth: {
    userEntity: "Korisnik",
    methods: {
      google: {
        configFn: getConfig,
        userSignupFields,
      },
    },
    onBeforeLogin,
    onAuthSucceededRedirectTo: "/",
    onAuthFailedRedirectTo: "/login",
  },
  db: {
    seeds: [pregledBaze, seedKatalog, seedSve],
  },
  client: {
    rootComponent: App,
  },
  spec: [
    query(dohvatiIzvodjaca, {
      entities: ["Izvodjac", "Album", "Pjesma"],
    }),
    query(dohvatiKoncert, {
      entities: ["Koncert", "MjestoKoncerta", "Izvodjac", "PrijavaNaKoncert"],
      // auth: false, //koncerte vidi i neprijavljen korisnik
    }),
    action(prijaviNaKoncert, {
      entities: ["Koncert", "PrijavaNaKoncert", "Korisnik"],
    }),
    route("ConcertDetailRoute", "/concerts/:id", page(ConcertDetailPage)),
    route("HomeRoute", "/", page(LandingPage)),
    route("LoginRoute", "/login", page(LoginPage)),
    route("MapRoute", "/map", page(MapPage)),
    route("ArtistRoute", "/artists/:id", page(ArtistPage)),
    musicbrainzSpec,
    landingSpec,
    adminSpec,
    moderacijaSpec,
    searchSpec,
    katalogSpec,
    ocjeneSpec,
    profilSpec,
    kartaSpec,
    route("SearchRoute", "/search", page(SearchPage)),
    // Mora biti zadnja: hvata sve adrese koje nijedna ruta iznad nije pogodila
    route("NotFoundRoute", "*", page(NotFoundPage)),
  ],
});
