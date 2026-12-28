--Jedna vidljiva recenzija po korisniku i stavci (uklonjene su izuzete, pa ostaju zapisane nakon moderacije)
CREATE UNIQUE INDEX uq_vidljiva_recenzija ON "Recenzija" ("sifKorisnik", "sifStavka") WHERE "stanje" = 'vidljiva';
