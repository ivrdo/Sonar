# 5. Ispitivanje

Ovo poglavlje opisuje što se u aplikaciji Sonar ispituje, kako se ispituje i gdje se vide rezultati. Ispitni slučajevi vežu se uz zahtjeve iz [analize zahtjeva](2-Analiza-zahtjeva.md) (F-xxx, NF-xx). Rezultati se u tablicama upisuju tek nakon stvarnog izvođenja slučaja, do tada u stupcima „Stvarni rezultat” i „Ishod” stoji **Nije pokrenuto**.

## 5.1 Pristup ispitivanju

Ispitivanje je podijeljeno na dvije razine: automatizirane testove klijentskog koda i ručno ispitivanje glavnog toka u pokrenutoj aplikaciji.

**Automatizirani testovi (Vitest).** Pokreću se naredbom `wasp test client run` u direktoriju `wasp/`. Testovi su smješteni uz izvorni kod (`*.test.ts` i `*.test.tsx`) i ispituju:

- pravilo gumba „Apply” na stranici koncerta (`izracunajStanjeButton` u `src/operations/pomocno.ts`): stanja `APPLY`, `PRIJAVLJEN`, `POPUNJENO` i `ZATVORENO` te njihov redoslijed;
- komponentu `ConcertCard`: prikaz naslova, datuma, vremena i mjesta te poveznicu na stranicu koncerta;
- sekcije landinga (nadolazeći koncerti, popularni izvođači, mjesta), cijelu stranicu landinga te stranice koncerta i izvođača;
- pravila administracije (`src/admin/pravila.ts`): koje uloge administrator smije dodijeliti, zabranu promjene i deaktivacije vlastitog računa te brisanje veze na izvođača i veze na mjesto pri promjeni uloge.

Stranice se crtaju u običan HTML tekst (`renderToStaticMarkup` iz Reacta), a Waspovi moduli (`useQuery`, `Link`) zamijenjeni su lažnima. Testovi stoga ne trebaju poslužitelj ni bazu: provjerava se kako se prikazuju podaci koje bi vratili queryji. Što točno vraćaju queryji, ovdje se ne ispituje.

**Poslužiteljski kod nije pokriven automatiziranim testovima.** Naredba `wasp test client` izvodi Vitest kroz Waspov dodatak koji odbija svaki uvoz iz `wasp/server`, a Wasp testiranje servera ne podržava. Queryji i akcije (`prijaviNaKoncert` i operacije administracije u `src/admin/operations.ts`) zato se ispituju ručno u pokrenutoj aplikaciji (ispitni slučajevi ST-xx u poglavlju 5.2). Pravila administracije zbog toga su izdvojena u `src/admin/pravila.ts`, bez uvoza iz `wasp/server`, pa ih automatizirani testovi mogu ispitati.

**Ručno ispitivanje.** Na javnoj adresi <https://sonar-client.onrender.com> prolazi se glavni tok: prijava, landing, pretraga, stranica izvođača, stranica koncerta i prijava na koncert, na mobitelu (širina 375 px) i na računalu. Istodobne prijave na zadnje slobodno mjesto (NF-07) ispituju se isključivo ručno, jer ovise o zaključavanju retka koncerta u pravoj bazi podataka.

## 5.2 Ispitni slučajevi

Oznaka **CT-xx** označava automatizirani test (poveznica vodi na izvorni kod testa), a **ST-xx** ručni ispitni slučaj na razini sustava.

### Automatizirani testovi

| ID ispitnog slučaja | Scenarij ispitivanja | Ulazni podaci | Očekivani rezultat | Stvarni rezultat | Ishod | Koraci ispitivanja |
| --- | --- | --- | --- | --- | --- | --- |
| CT-01 | Gumb „Apply”: korisnik se može prijaviti (F-024) | Stanje koncerta `OTVORENE_PRIJAVE`, koncert sutra, 10 slobodnih mjesta, korisnik nije prijavljen na koncert. | `APPLY` | Test prošao. | Prošlo | `wasp test client run`; [pomocno.test.ts](../wasp/src/operations/pomocno.test.ts) |
| CT-02 | Gumb „Apply”: nema slobodnih mjesta (F-024) | Kao CT-01, ali 0 slobodnih mjesta. | `POPUNJENO` | Test prošao. | Prošlo | Isto; [pomocno.test.ts](../wasp/src/operations/pomocno.test.ts) |
| CT-03 | Gumb „Apply”: koncert nije u stanju otvorenih prijava (F-024) | Kao CT-01, ali stanje koncerta `ODRZAN`. | `ZATVORENO` | Test prošao. | Prošlo | Isto; [pomocno.test.ts](../wasp/src/operations/pomocno.test.ts) |
| CT-04 | Gumb „Apply”: koncert je već počeo (F-024) | Kao CT-01, ali početak koncerta jučer. | `ZATVORENO` | Test prošao. | Prošlo | Isto; [pomocno.test.ts](../wasp/src/operations/pomocno.test.ts) |
| CT-05 | Gumb „Apply”: korisnik je već prijavljen (F-024) | Kao CT-01, ali korisnik već ima prijavu. | `PRIJAVLJEN` | Test prošao. | Prošlo | Isto; [pomocno.test.ts](../wasp/src/operations/pomocno.test.ts) |
| CT-06 | Redoslijed pravila: prijavljen korisnik i popunjen koncert | Korisnik ima prijavu, 0 slobodnih mjesta. | `PRIJAVLJEN` (prijavljeni korisnik uvijek vidi svoju ulaznicu). | Test prošao. | Prošlo | Isto; [pomocno.test.ts](../wasp/src/operations/pomocno.test.ts) |
| CT-07 | Redoslijed pravila: zatvorene prijave i popunjen koncert | Stanje koncerta `ODRZAN`, 0 slobodnih mjesta. | `ZATVORENO` | Test prošao. | Prošlo | Isto; [pomocno.test.ts](../wasp/src/operations/pomocno.test.ts) |
| CT-08 | `ConcertCard`: prikaz podataka koncerta | Naslov „Orbita + Kiša u Svibnju”, „Fri 20 Nov”, 20:00, „Dom kulture, Zagreb”. | Prikazani su naslov te redak „Fri 20 Nov · 20:00 · Dom kulture, Zagreb”. | Test prošao. | Prošlo | `wasp test client run`; [ConcertCard.test.tsx](../wasp/src/components/ConcertCard.test.tsx) |
| CT-09 | `ConcertCard`: poveznica na koncert | Kartica s id-em koncerta 7. | Kartica vodi na `/concerts/7`. | Test prošao. | Prošlo | Isto; [ConcertCard.test.tsx](../wasp/src/components/ConcertCard.test.tsx) |
| CT-10 | Sekcije landinga: prikaz podataka iz querya (F-001) | Lažni `useQuery` vraća jedan koncert, jednog izvođača i jedno mjesto. | Prikazani su koncert s datumom, vremenom i mjestom, izvođač i mjesto. | Test prošao. | Prošlo | `wasp test client run`; [pages.test.tsx](../wasp/src/pages/pages.test.tsx) |
| CT-11 | `ConcertDetailPage`: prikaz koncerta (F-024) | Lažni `dohvatiKoncert` vraća koncert s izvođačima „Orbita” i „Kiša u Svibnju” i stanjem gumba `APPLY`. | Naslov je „Orbita + Kiša u Svibnju”, a gumb piše „Apply”. | Test prošao. | Prošlo | Isto; [pages.test.tsx](../wasp/src/pages/pages.test.tsx) |
| CT-12 | `ArtistPage`: prikaz izvođača (F-008) | Lažni `dohvatiIzvodjaca` vraća izvođača „Orbita” s albumom „Valovi” i pjesmom „Bez mjeseca”. | Prikazani su ime izvođača, album u diskografiji i pjesma s albuma. | Test prošao. | Prošlo | Isto; [pages.test.tsx](../wasp/src/pages/pages.test.tsx) |
| CT-13 | `LandingPage`: prikaz sekcija (F-001) | Lažni `useQuery` vraća koncert, izvođača i mjesto; lažni `useAuth` vraća da nitko nije prijavljen. | Prikazane su sekcije nadolazećih koncerata, popularnih izvođača i mjesta. | Test prošao. | Prošlo | Isto; [pages.test.tsx](../wasp/src/pages/pages.test.tsx) |
| CT-16 | Administracija: dodjela uloge moderatora (F-043) | Administrator (šifra 1) mijenja ulogu aktivnom korisniku (šifra 2) u `MODERATOR`. | Promjena je dopuštena (funkcija vraća `null`, bez poruke greške). | Test prošao. | Prošlo | `wasp test client run`; [pravila.test.ts](../wasp/src/admin/pravila.test.ts) |
| CT-17 | Administracija: promjena vlastite uloge (F-043) | Administrator (šifra 1) mijenja ulogu računu sa šifrom 1 u `SLUSATELJ`. | Poruka „Nije dozvoljeno mijenjati vlastitu ulogu.” | Test prošao. | Prošlo | Isto; [pravila.test.ts](../wasp/src/admin/pravila.test.ts) |
| CT-18 | Administracija: nepostojeća uloga (F-043) | Administrator (šifra 1) korisniku (šifra 2) dodjeljuje ulogu „GOSPODAR SVEMIRA”. | Poruka „Ovo nije uloga koju administrator može dodijeliti za korisnika!” | Test prošao. | Prošlo | Isto; [pravila.test.ts](../wasp/src/admin/pravila.test.ts) |
| CT-19 | Administracija: uloga izvođača ne dodjeljuje se iz administracije (F-043) | Administrator (šifra 1) korisniku (šifra 2) dodjeljuje `IZVODJAC`. | Poruka „Ovo nije uloga koju administrator može dodijeliti za korisnika!” | Test prošao. | Prošlo | Isto; [pravila.test.ts](../wasp/src/admin/pravila.test.ts) |
| CT-20 | Administracija: promjena uloge briše veze (F-043) | Nova uloga `SLUSATELJ`. | Spremaju se `uloga = SLUSATELJ`, `zastupaMbid = null` i `upravljaSifMjestoKoncerta = null`. | Test prošao. | Prošlo | Isto; [pravila.test.ts](../wasp/src/admin/pravila.test.ts) |
| CT-21 | Administracija: deaktivacija vlastitog računa (F-045) | Administrator (šifra 1) deaktivira račun sa šifrom 1. | Poruka „Administrator ne smije samog sebe deaktivirati.” | Test prošao. | Prošlo | Isto; [pravila.test.ts](../wasp/src/admin/pravila.test.ts) |

### Ručni slučajevi (javna adresa)

Preduvjeti: javna adresa je dostupna i na njoj je najnovija verzija grane, za prijavu je potreban Googleov račun koji je među testnim korisnicima OAuth klijenta, za ST-03 račun sa statusom `SUSPENDIRAN`, za ST-11 i ST-12 koncert u stanju `OTVORENE_PRIJAVE` s 0, odnosno 1 slobodnim mjestom, za ST-19 i ST-20 administratorski račun (prvog administratora postavlja održavatelj u bazi, 6.3) i drugi Googleov račun.

| ID ispitnog slučaja | Scenarij ispitivanja | Ulazni podaci | Očekivani rezultat | Stvarni rezultat | Ishod | Koraci ispitivanja |
| --- | --- | --- | --- | --- | --- | --- |
| ST-01 | Javni pregled bez prijave (F-001, F-010) | Neprijavljeni korisnik. | Landing prikazuje nadolazeće koncerte, popularne izvođače i mjesta te navod izvora podataka u podnožju. | Kako je očekivano. | Prošlo | Otvoriti javnu adresu u anonimnom prozoru; provjeriti sekcije i podnožje. |
| ST-02 | Prijava preko Googlea (F-002) | Valjan Google račun s aktivnim statusom. | Nakon odabira računa korisnik je prijavljen i vraćen u aplikaciju. | Prijava preko Googlea uspjela; korisnik je vraćen u aplikaciju kao prijavljen. | Prošlo | Otvoriti stranicu za prijavu; odabrati „Continue with Google”; odabrati račun; provjeriti povratak u aplikaciju. |
| ST-03 | Prijava suspendiranog računa (F-002) | Račun sa statusom `SUSPENDIRAN`. | Prijava je odbijena, korisnik nije prijavljen. | Račun sa statusom `suspendiran` (postavljen u bazi) pokušao se prijaviti preko Googlea. Prijava je odbijena, a korisniku je prikazana poruka „Vaš račun je privremeno suspendiran. Prijava s ovim računom nije moguća.” Nakon vraćanja statusa na `aktivan` prijava je ponovno uspjela. | Prošlo | Postaviti status računa u bazi; pokušati prijavu preko Googlea; provjeriti da korisnik nije prijavljen. |
| ST-04 | Pretraga kataloga (F-008) | Pojam „orbita”; pojam bez rezultata. | Za „orbita” prikazuju se rezultati; za pojam bez rezultata prikazuje se prazno stanje. | Kako je očekivano. | Prošlo | Upisati pojam u traku za pretragu; potvrditi; provjeriti adresu `/search?q=…` i rezultate. |
| ST-05 | Nepostojeća adresa | Adresa `/nema-me`. | Prikazuje se stranica „nije pronađeno”. | Kako je očekivano. | Prošlo | Otvoriti adresu; provjeriti stranicu. |
| ST-06 | Stranica izvođača (F-008) | Klik na izvođača iz popularnih. | Otvara se stranica izvođača s njegovim imenom i diskografijom. | Otvorila se stranica izvođača s imenom i diskografijom. | Prošlo | S landinga kliknuti izvođača; provjeriti da se prikazuje isti izvođač koji je na kartici. |
| ST-07 | Stranica koncerta (F-024) | Klik na koncert iz nadolazećih. | Otvara se stranica koncerta s naslovom, datumom, mjestom, popisom izvođača i podacima o mjestu. | Otvorila se stranica koncerta s naslovom, datumom, mjestom, izvođačima i podacima o mjestu. | Prošlo | S landinga kliknuti karticu koncerta; provjeriti da se prikazuje isti koncert koji je na kartici. |
| ST-08 | Prijava na koncert (F-024) | Prijavljeni slušatelj; koncert u stanju `OTVORENE_PRIJAVE` s više slobodnih mjesta. | Nakon klika na „Apply” gumb piše „Show ticket”; u bazi nastaje jedna prijava u stanju `PRIJAVLJEN` s QR kodom; slobodnih mjesta je jedno manje. | Na koncertu 18 gumb je nakon klika na „Apply” prešao u „Show ticket”. U bazi je nastao jedan redak prijave sa stanjem `prijavljen` i QR kodom oblika `SONAR-18-175-…`, a slobodnih mjesta bilo je 51 umjesto 52. | Prošlo | Prijaviti se; otvoriti koncert; zabilježiti broj slobodnih mjesta; kliknuti „Apply”; osvježiti stranicu; provjeriti prijavu u bazi. |
| ST-09 | Prijava bez prijave u sustav (NF-02) | Neprijavljeni korisnik na stranici koncerta. | Prijava nije moguća; u bazi ne nastaje prijava. | Klik na „Apply” ne daje korisniku nikakvu poruku. Server je odbio zahtjev `POST /operations/prijavi-na-koncert` s kodom 401 i porukom „Za prijavu na koncert morate biti prijavljeni.” (vidljivo u konzoli preglednika), pa prijava nije nastala. | Prošlo (s napomenom: korisnik ne dobiva poruku) | Odjaviti se; otvoriti koncert; kliknuti „Apply”; u konzoli preglednika provjeriti odgovor poslužitelja. |
| ST-10 | Dvostruka prijava (F-024) | Korisnik koji je već prijavljen na koncert. | Gumb piše „Show ticket”; broj prijava korisnika na taj koncert ostaje jedan. | Nakon osvježavanja stranice koncerta 18 gumb i dalje piše „Show ticket”; upit nad bazom pokazuje jednu aktivnu prijavu tog korisnika na taj koncert. | Prošlo | Nakon ST-08 ponovno otvoriti isti koncert; provjeriti gumb i broj prijava u bazi. |
| ST-11 | Popunjen koncert (F-024) | Koncert bez slobodnih mjesta. | Gumb piše „Sold out” i onemogućen je; prijava nije moguća. | Na koncertu 1 (upit nad bazom: 0 slobodnih mjesta) gumb piše „Sold out”. Klik na gumb ne daje nikakav učinak. | Prošlo | Otvoriti popunjen koncert; provjeriti gumb. |
| ST-12 | Istodobne prijave na zadnje mjesto (NF-07) | Koncert s jednim slobodnim mjestom; dva različita računa. | Točno jedna prijava uspijeva; broj aktivnih prijava jednak je broju mjesta. | Dva računa u dva preglednika kliknula su „Apply” na koncertu 2 (jedno slobodno mjesto), a klik je zakazan skriptom za isti trenutak (oko 17:30:31). Jedan zahtjev odbijen je s kodom 409 i porukom „Nema slobodnih mjesta, koncert je popunjen.”, a u drugom je gumb prešao u „Show ticket”. U bazi je nastala jedna nova prijava (`sifPrijavaNa` 818), a koncert 2 ima 30 aktivnih prijava od 30 mjesta (0 slobodnih). Redoslijed dolaska zahtjeva na poslužitelj nije mjeren, pa slučaj potvrđuje ishod (kapacitet nije premašen), a ne da su zahtjevi stigli u istom trenutku. | Prošlo | Pripremiti koncert (broj mjesta = broj aktivnih prijava + 1); u dva preglednika prijaviti različite račune; istodobno kliknuti „Apply”; u bazi provjeriti broj aktivnih prijava na koncert (prijave koje nisu `OTKAZAN`). |
| ST-13 | Nepostojeći koncert | Adresa `/concerts/99999`. | Prikazuje se poruka „Concert not found.” | Prikazala se poruka „Concert not found.” | Prošlo | Otvoriti adresu; provjeriti poruku. |
| ST-14 | Responzivnost glavnog toka (NF-09) | Širina 375 px i širina računala. | Landing, pretraga, izvođač i koncert čitljivi su bez vodoravnog pomicanja; na mobitelu je vidljiva donja navigacija. | Kako je očekivano. | Prošlo | U alatima preglednika postaviti širinu 375 px; proći glavni tok; ponoviti na računalu. |
| ST-19 | Promjena i oduzimanje uloge (F-043, NF-02) | Administratorski račun; korisnik s ulogom izvođača; račun bez uloge administratora. | Odabrana uloga sprema se u bazu, a tablica se osvježi bez ponovnog učitavanja stranice. Korisnik izvođač nakon odabira „Listener” ima ulogu slušatelja i prazan `zastupaMbid`. Račun bez uloge administratora na `/admin` vidi „Not allowed”, a `dohvatiKorisnike` vraća 403. | Još nije izvedeno na javnoj adresi (funkcionalnost je u PR-u za #74). Lokalno (19.12.2026.) provjerena je dodjela uloge moderatora: korisnik 89 u bazi ima ulogu `moderator`. | Nije izvedeno | Prijaviti se kao administrator; otvoriti `/admin`; korisniku dodijeliti „Moderator”; korisniku izvođaču odabrati „Listener”; u bazi provjeriti `uloga` i `zastupaMbid`; prijaviti se računom bez uloge administratora i otvoriti `/admin`. |
| ST-20 | Deaktivacija računa (F-045) | Administratorski račun; drugi Googleov račun prijavljen u privatnom prozoru. | Račun ima status `DEAKTIVIRAN`, sesija mu je obrisana pa ga osvježavanje stranice odjavljuje, a nova prijava odbija se porukom „Vaš račun je deaktiviran. Prijava s ovim računom nije moguća.” | Još nije izvedeno na javnoj adresi. Lokalno (19.12.2026.) deaktiviran je korisnik 92, koji u bazi ima status `deaktiviran`. Odjava prijavljenog korisnika nije provjerena. | Nije izvedeno | Prijaviti drugi račun u privatnom prozoru; kao administrator na `/admin` odabrati „Deactivate” i potvrditi; osvježiti privatni prozor; pokušati ponovnu prijavu. |

## 5.3 Provedena ispitivanja i rezultati

**Najnovije izvođenje:** automatizirani testovi, 19.12.2026., grana `admin-stranica`, lokalno (Vitest), 19 od 19 testova prošlo. Ručni slučajevi ST-01 do ST-14 izvedeni su na javnoj adresi; ST-19 i ST-20 izvode se nakon spajanja u `master`.

| ID ispitivanja ili izvođenja | Datum i revizija aplikacije | Okruženje | Opaženi rezultat i ishod | Dokaz |
| --- | --- | --- | --- | --- |
| CT-01 do CT-13, CT-16 do CT-21 | 19.12.2026., grana `admin-stranica` (prije spajanja) | Lokalno, Vitest (`npx vitest run`, isti testovi kao `wasp test client run`) | 19 od 19 testova prošlo (4 testne datoteke) | – |
| CT-01 do CT-13 | 18.11.2026., revizija `e622b14` | Lokalno, `wasp test client run` | 13 od 13 testova prošlo (3 testne datoteke) | Ispis naredbe `wasp test client run`: [vitest-ispis.txt](ispitivanje-dokazi/vitest-ispis.txt) |
| ST-01, ST-04, ST-05, ST-14 | 18.11.2026., verzija koja je bila na javnoj adresi | Javna adresa | Rezultati upisani u poglavlju 5.2 | – |
| ST-06, ST-07, ST-09, ST-13 | 18.11.2026., master nakon PR-a #31 (točan commit nije provjeren) | Javna adresa | Rezultati upisani u poglavlju 5.2 | – |
| ST-02, ST-08, ST-10, ST-11 | 18.11.2026., master nakon PR-a #31 (točan commit nije provjeren) | Javna adresa; stanje baze provjereno upitima iz IntelliJa | Rezultati upisani u poglavlju 5.2 | – |
| ST-12 | 18.11.2026., master nakon PR-a #31 (točan commit nije provjeren) | Javna adresa; dva računa u dva preglednika, stanje baze provjereno upitima iz IntelliJa | Rezultat upisan u poglavlju 5.2 | – |
| ST-03 | 18.11.2026., master nakon PR-a #31 (točan commit nije provjeren) | Javna adresa; status računa postavljen i vraćen u bazi upitima iz IntelliJa | Rezultat upisan u poglavlju 5.2 | – |

Nakon ispitivanja prijava iz ST-12 (koncert 2) je otkazana, a status računa iz ST-03 vraćen je na `aktivan`. Prijava iz ST-08 (koncert 18) ostala je u bazi.

Slučaj koji ne uspije ili ga nije moguće izvesti (npr. jer funkcionalnost još nije dostupna na javnoj adresi) bilježi se u stvarnom stanju, uz poveznicu na odgovarajući zadatak (Issue). Nakon ispravka slučaj se ponovno izvodi.

## 5.4 Poznati nedostaci i ograničenja ispitivanja

| Problem ili ograničenje | Korisniku vidljiv učinak ili neprovjereno ponašanje | Dokaz ili poveznica na zadatak |
| --- | --- | --- |
| Poslužiteljski kod nije pokriven automatiziranim testovima | Pravila prijave (kapacitet, dvostruka prijava, ovlasti) provjeravaju se samo ručno (ST-08 do ST-13). | Odjeljak 5.1. |
| Istodobne prijave na zadnje mjesto (NF-07) ispituju se samo ručno | Zaključavanje u bazi provjereno je samo ručnim slučajem ST-12. | ST-12. |
