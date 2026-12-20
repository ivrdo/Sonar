import { defineUserSignupFields } from "wasp/server/auth";

export function getConfig() {
  return {
    // Ovo su scopeovi koje Wasp zatraži od Google
    scopes: ["profile", "email"],
  };
}

export const userSignupFields = defineUserSignupFields({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  nazKorisnik: (data: any) => data.profile.name ?? data.profile.email,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  email: (data: any) => data.profile.email,
});
