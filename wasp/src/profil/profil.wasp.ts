import { type Spec, action, page, query, route } from "@wasp.sh/spec";
import {
  dohvatiGradove,
  dohvatiMojProfil,
  spremiProfil,
} from "./operations" with { type: "ref" };
import {
  dohvatiIzvodjaceZaOdabir,
  dohvatiZanrove,
  zavrsiOnboarding,
} from "./onboarding" with { type: "ref" };
import { EditProfilePage } from "./EditProfilePage" with { type: "ref" };
import { OnboardingPage } from "./OnboardingPage" with { type: "ref" };
import { ProfilePage } from "./ProfilePage" with { type: "ref" };

export const profilSpec: Spec = [
  route("ProfileRoute", "/profile", page(ProfilePage, { authRequired: true })),
  route(
    "EditProfileRoute",
    "/profile/edit",
    page(EditProfilePage, { authRequired: true }),
  ),
  // Novog korisnika ovamo šalje App
  route(
    "OnboardingRoute",
    "/onboarding",
    page(OnboardingPage, { authRequired: true }),
  ),
  query(dohvatiMojProfil, { entities: ["Korisnik", "Mjesto"] }),
  query(dohvatiGradove, { entities: ["Mjesto"] }),
  // Dijeli Korisnik s podacima o prijavi, pa se novo ime odmah vidi i u gornjoj traci
  action(spremiProfil, { entities: ["Korisnik", "Mjesto"] }),
  query(dohvatiZanrove, { entities: ["Oznaka"] }),
  query(dohvatiIzvodjaceZaOdabir, { entities: ["Izvodjac", "IzvodjacOznaka"] }),
  action(zavrsiOnboarding, {
    entities: ["Korisnik", "Mjesto", "Oznaka", "Izvodjac"],
  }),
];
