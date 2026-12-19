import { HttpError } from "wasp/server";
import type { AuthUser } from "wasp/auth";
import type { KorisnikUloga } from "@prisma/client";

export function zahtijevaUloge(
  user: AuthUser | null | undefined,
  uloge: KorisnikUloga[],
): AuthUser {
  if (!user) {
    throw new HttpError(401, "Morate biti prijavljeni.");
  }
  if (user.status !== "AKTIVAN" || !uloge.includes(user.uloga)) {
    throw new HttpError(403, "Nemate ovlasti za ovu radnju.");
  }
  return user;
}
