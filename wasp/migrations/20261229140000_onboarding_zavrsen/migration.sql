-- AlterTable
ALTER TABLE "Korisnik" ADD COLUMN     "onboardingZavrsen" BOOLEAN NOT NULL DEFAULT false;

-- Onboarding je samo za nove korisnike (F-004), pa ga oni koji već imaju račun preskaču
UPDATE "Korisnik" SET "onboardingZavrsen" = true;
