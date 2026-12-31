# 4. Arhitektura i oblikovanje

**Cilj:** Definirati arhitekturni stil, dekompoziciju programa na podsustave i module, organizaciju podataka te dinamičko ponašanje tijekom izvođenja. Arhitektura predstavlja temelj za implementaciju i ažurira se pri svakoj važnijoj promjeni projektnih odluka.

| Arhitekturni pogled | Ključno inženjersko pitanje | Primijenjeni model ili dijagram |
| :--- | :--- | :--- |
| **Strategija rješenja** | Koji stil i temeljne odluke određuju program? | Tablica odluka (odjeljak 4.1) |
| **Struktura podsustava** | Koji su glavni dijelovi i kako komuniciraju? | Dijagram komponenata |
| **Model podataka** | Kako su strukturirani trajni podaci programa? | Relacijski ER dijagram |
| **Struktura koda** | Kako su dodijeljene odgovornosti i ključne klase? | Reprezentativni dijagram razreda |
| **Dinamičko ponašanje** | Kako moduli surađuju pri obradi ključnih transakcija? | sekvencijski dijagram |
| **Stanja sustava** | Kako ključni domenski objekt mijenja svoja stanja? | Dijagram stanja |
| **Fizički razmještaj** | Na kojim se izvršnim čvorovima program izvodi? | Dijagram razmještaja (poglavlje 6) |

---

Za svaki UML dijagram čuvajte čitljivu sliku i PlantUML izvor, kako je opisano na stranici [Home](./Home.md). U dovršenoj stranici koristite vlastite projektne odluke i modele.

## 4.1 Ključne arhitekturne odluke

**Cilj:** Objasniti nekoliko arhitekturnih odluka koje najviše utječu na rješenje i navesti njihove projektno specifične razloge.

| Odluka | Razmatrana alternativa | Projektno specifično obrazloženje i kompromis |
| --- | --- | --- |
| **Radni okvir Wasp (deklarativni full-stack okvir)** nad React klijentom, Node.js poslužiteljem i Prisma ORM-om; cijela aplikacija pisana u TypeScriptu/TSX-u. | Java Spring Boot ili Python Django s odvojeno izrađenim klijentom. | Spring Boot i Django zbog svojih tehnoloških ograničenja nameću strogu podjelu na backend i frontend, a time i podjelu zadataka u timu na "one koji rade poslužitelj" i "one koji rade sučelje". Wasp omogućuje vertikalni rad: jedan funkcijski zahtjev (stranice, rute, upiti i akcije koje čitaju i mijenjaju entitete) definira se kroz cijeli stog u istom jeziku, pa jedan član tima može preuzeti značajku od baze do sučelja, bez čekanja na kolegu koji radi drugi dio. Konfiguracija aplikacije (stranice, rute, upiti, akcije, prijava, pozadinski poslovi, entiteti) izražena je deklarativno u eDSL-u na jednom mjestu, a ne raspršena po konvencijama, što se izravno preslikava na arhitekturne koncepte s kolegija i održava dizajn preglednim svim članovima tima. Wasp iz deklarativne konfiguracije generira povezivanje klijenta i poslužitelja, pa se operacije pozivaju s klijenta uz tipsku sigurnost bez ručnog pisanja API sloja. Definicija entiteta i konfiguracija baze rješavaju se preko Prisme, integrirane u Wasp, pa i podatkovni model ostaje deklarativan. Wasp razvija tim iz Hrvatske. Kompromis: Wasp je mlad okvir s manjom zajednicom i manje primjera od Springa ili Djanga, a nova inačica može donijeti nekompatibilne promjene, pa se inačica učvršćuje u projektu. Okvir ne zamjenjuje projektiranje: pravila domene ostaju u servisima iz slojevite organizacije poslužitelja , a ono što Wasp ne podržava (npr. okidači i `CHECK` ograničenja) pišemo ručno u SQL migracijama. |   
| **Modularni monolit:**<br/> jedna Wasp aplikacija (React klijent, Node.js poslužitelj i Prisma ORM) s jednom PostgreSQL bazom. | Mikroservisi (katalog, koncerti, preporuke, obavijesti) ili zasebno izrađeni klijent i API. | Podaci Sonara gusto su povezani: ocjene, recenzije, koncerti, prijave i preporuke dijele korisnike i stavke, a prijava na koncert mora biti transakcijska (NF-07). Za opseg ovog projekta jedan razmještaj znači manje rada na integraciji i postavljanju, a zasebni klijent i API zahtijevali bi povezivanje koje Wasp riješava. Kompromis: kvar aplikacije ili baze zaustavlja sve funkcije, a dijelovi se ne mogu skalirati neovisno. |
| **Slojevita organizacija poslužitelja:**<br/>operacije -> servisi domene -> repozitoriji (Prisma)  | Poslovna logika izravno u operacijama, s Prisma pozivima u svakoj operaciji. | Pravila poput kapaciteta mjesta, prijalaza stanja koncerta i broja uklonjenih sadržaja do suspenzije imaju jedno mjesto i mogu se ispitati bez HTTP-a i baze (C-05). Kompromis: više datoteka i razreda, pa se servisi uvode samo gdje postoji pravilo domene, a ne za svaku jednostavnu radnju čitanja. |
| **Relacijska pohrana (PostgreSQL).** | Dokumentno orijentirana pohrana.  | Podaci imaju mnogo veza i ograničenja (jedinstveni QR kod, jedna aktivna prijava po koncertu, ocjena od 1 do 5), a nekoliko radnji traži transakciju. Kompromis: promjena sheme traži migracije, a ograničenja koja Prisma ne izražava pišu se ručno u SQL-u migracije. |
| **Nadentitet Stavka**<br/>za sve što se ocjenjuje, označava sa "sviđa mi se", recenzira, stavlja na listu ili preporučuje. | Zasebne tablice po vrsti sadržaja (prva inačica modela: tri tablice ocjena, recenzija s tri neobavezna ključa i dvije tablice preporuka) ili polimorfna  veza s tekstualnim tipom i općim identifikatorima bez stranog ključa. | Izvođač, album, pjesma i koncert imaju obavezan jedinstven strani ključ prema stavci, a ocjena, oznaka "sviđa mi se", recenzija, lista i preporuka referenciraju samo stavku. Recenzija tako ima jedan obavezan ključ umjesto tri neobavezna, a nova vrsta stavke ne mijenja model. Kompromis: pravilo "točno jedan podtip" ne izražava sama shema, pa stavka i njezin podtip moraju nastati u istoj transakciji, a zabranu ocjena i recenzija za koncerte provodi okidač u migraciji. Upiti po vrsti sadržaja traže jedno spajanje više. |
| **Preporuke se računaju unaprijed, jednom na sat, uz zamjenjive strategije.** | Izračun pri svakom prikazu preporuka ili pri svakoj promjeni ponašanja korisnika.  | Prikaz čita gotove zapise pa ne ovisi o trajanju izračuna (NF-05). Za svakog se korisnika sprema najviše 20 do 50 najboljih preporuka, a stare se zamjenjuju novima (F-020). Algoritam je iza sučelja s više implementacija pa se može zamijeniti (C-04). Kompromis: preporuke mogu kasniti do sat vremena za promjenom ponašanja korisnika, a izračun za sve korisnike troši pozadinsko vrijeme (AS-03 pretpostavlja stotine korisnika i treba ju izmjeriti). |
| **Vlastiti katalog; vanjski servisi samo u pozadinskom dohvatu, iza adaptera.** | Izravni pozivi prema MusicBrainzu i Last.fmu tijekom rada aplikacije ili potpuni zrcalni uvoz njihovih kataloga.  | MusicBrainz dopušta otprilike jedan zahtjev u sekundi, a uvjeti korištenja moraju se poštovati (C-02, NF-06), dok aplikacija mora raditi i kad su servisi nedostupni (NF-04). Zato se ograničen podskup uvozi jednokratno u datoteku koju koristi cijeli tim (F-007), a novi izvođači dohvaćaju se u pozadini uz ograničen broj ponavljanja i stanju "u obradi", "dohvaćen" i "neuspjelo" (F-009). Pozivi idu kroz adaptere koji skrivaju protokol i pogreške. Kompromis: novi izvođač nije odmah dostupan, a katalog nije potpun. |
| **Prijava putem Googlea (OpenID Connect / OAuth 2.0); uloga je atribut korisnika, a ovlasti se provjeravaju na poslužitelju.**  | Vlastite lozinke; uloge kao podtipovi korisnika u zasebnim tablicama.  | Zahtjev C-01 traži Googleovu prijavu, pa aplikacija ne pohranjuje lozinke. Uloga je atribut jer veificirani izvođač uz to može sve što i slušatelj, pa bi podtipovi samo umnožili tablice. Kompromis: ako je Google nedostupan, nitko se ne može prijaviti. |
| **Osvježavanje u stvarnom vremenu periodičnim dohvaćanjem (oko 10s)**  | WebSocket ili Server-Sent Events.   | NF-08 izričito dopušta periodično dohvaćanje, a ono ne traži trajne veze. Kompromis: promjena je vidljiva tek pri sljedećem dohvaćanju, a opterećenje raste s brojem otvorenih stranica. Odluka je nacrt dok se ne izmjeri na stvarnoj aplikaciji.  |
| **Pozadinski poslovi unutar iste aplikacije** <br/>(rasporedni i poslovi pokrenuti na zahtjev). | Zaseban radni proces ili vanjski planer zadataka.  | Dohvat kataloga, satni izračun preporuka, istek prijedloga i podsjetnici koriste isti kod i istu bazu kao ostatak sustava. Kompromis: kad aplikacija ne radi, ne rade ni poslovi. |
| **QR ulaznice skenira web-klijent kamerom mobilnog uređaja.** | Zasebna mobilna aplikacija.  | NF-09 traži web aplikaciju prilagođenu mobilnim uređajima, ukjljučujući skeniranje pri ulazu. Kompromis: kamera u pregledniku radi samo preko HTTPS-a i uz dopuštenje korisnika. |





## 4.2 Gradivni blokovi i UML dijagram komponenata

**Cilj:** Prikazati logičku podjelu programa na komponente, njihova sučelja i vanjske integracije. Dijagram komponenata prikazuje logičku organizaciju, dok dijagram razmještaja prikazuje fizičko izvođenje. Ovaj prikaz ažurirajte kako sustav poprima konačan oblik.

**Dijagram komponenata:** na čekanju: 2. ciklus

| Komponenta | Odgovornost | Razlog za ovu granicu |
| --- | --- | --- |
|  |  |  |

Započnite crtanjem granice oko predloženog sustava. Unutar nje prepoznajte dijelove s različitim odgovornostima; planiranu bazu podataka aplikacije smjestite unutar granice, a usluge trećih strana izvan nje. Važne veze označite podatkom ili uslugom koja njima prolazi. Logička komponenta može biti modul unutar jedne poslužiteljske aplikacije: zaseban pravokutnik ne znači zasebno postavljenu uslugu. Tijekom implementacije ažurirajte dijagram kada se promijene odgovornosti ili veze. U završnoj inačici čitatelj treba moći povezati njegove dijelove s kodom. Dijagram razmještaja odgovara na pitanje gdje se ti dijelovi stvarno izvode.

## 4.3 Model podataka i oblikovanje razreda

**Cilj:** Objasniti važne informacije koje aplikacija pohranjuje i jedno reprezentativno područje oblikovanja na razini razreda. Model podataka i UML dijagram razreda odgovaraju na različita pitanja; jedno ne zamjenjuje drugo.

### 4.3.1 ER dijagram i model podataka

**Cilj:** Prikazati važne pohranjene entitete, njihove identifikatore i veze te dovoljno atributa za razumijevanje podataka aplikacije. ER dijagram odvojen je od reprezentativnog UML dijagrama razreda u nastavku.

![ER dijagram podataka sustava Sonar](./assets/diagrams/4-2-sonar-data-ERD.svg)

**Slika 4.2. ER dijagram podataka sustava Sonar**

**PlantUML izvor:** [izvor](./puml/4-2-sonar-data-ERD.puml)

**ER dijagram:** Slika 4.2. (relacijski prikaz s primarnim i stranim ključevima); izvorni konceptualni (Chenov) model izrađen u alatu ERDPlus: [`er-dijagram.png`](./model-podataka/er-dijagram.png) i opis [`model-podataka/README.md`](./model-podataka/README.md).  
**Izvor dijagrama:** konceptualni model: [`er-dijagram.erdplus`](./model-podataka/er-dijagram.erdplus).  
**Implementacija:** [`wasp/schema.prisma`](../wasp/schema.prisma) (modeli i nabrojani tipovi) te SQL migracije u [`wasp/migrations/`](../wasp/migrations/), koje sadrže pravila što ih Prisma shema ne izražava (okidači, `CHECK`, djelomični jedinstveni indeks).

**Što model pohranjuje.** Središnji tijek je koncert. Verificirani izvođač (korisnik je povezan s izvođačem vezom `Zastupa`) predlaže `Koncert` na nekom `MjestoKoncerta`. Koncert se održava točno na jednom mjestu, a `brojMjesta` ne smije prelaziti `kapacitet` tog mjesta.
Slušatelj se na koncert prijavljuje zapisom `PrijavaNaKoncert`, koji nosi stanje i jedinstveni `qrKod`. Korisnik može imati više prijava, a koncert više prijava, ali samo jednu aktivnu po paru korisnik-koncert. Izvođači koji nastupaju na koncertu zasebna su M:N veza, različita
od izvođača koji je koncert predložio.

Katalog (`Izvodjac`, `Album`, `Pjesma`, `Oznaka`) postoji neovisno o korisničkim računima, a izvođač se s korisnikom povezuje tek nakon provjere zahtjeva za ulogu (`ZahtjevZaUlogu`). Društveni dio (`Ocjena`, `Svidja`, `Recenzija`, `Lista`, praćenja) veže se na `Stavka`, pa jedna
tablica ocjena služi za izvođače, albume i pjesme. Moderaciju čine `PrijavaSadrzaja` i zapisnik `Zapis`, čiji je ključ (moderator, vrijeme).

**Što se ne pohranjuje.** Feed, statistika i broj slobodnih mjesta izvode se upitima. Kartografske pločice dolaze od vanjske usluge i nisu dio modela. Brisanje računa anonimizira redak korisnika (`email` je zato neobavezan), a ne briše ga.

### 4.3.2 Reprezentativni UML dijagram razreda

**Cilj:** Prije implementacije reprezentativnog dijela sustava modelirati i prikazati razrede ili sučelja potrebna za dodjelu odgovornosti, operacija i veza. Oblikovanje ažurirajte kada se te odluke promijene.

**Odabrano područje:** koncert i prijave na koncert, jer taj dio sadrži pravila domene (stanja koncerta, slobodna mjesta, jedna aktivna prijava po korisniku, QR ulaznica) i najstrože zahtjeve (NF-07). Sonar nema zasebne razrede servisa ni repozitorija: poslužiteljski dio čine Wasp operacije (funkcije u TypeScriptu), a podatke opisuju Prisma modeli. Zato dijagram operacije i module prikazuje kao razreda sa stereotipom, a Prisma modele s njihovim atributima i vezama. Prikazani su samo atributi i modeli važni za odabrano područje.

![Dijagram razreda za koncerte i prijave na koncert](./assets/diagrams/4-3-sonar-concert-registration-CD.svg)

**Slika 4.3. Dijagram razreda za koncerte i prijave na koncert**

**Dijagram razreda:** Slika 4.3.  
**PlantUML izvor:** [izvor](./puml/4-3-sonar-concert-registration-CD.puml)                                                
**Referenca na kod pri završnom pregledu:** [`wasp/schema.prisma`](../wasp/schema.prisma) (modeli), [`wasp/src/main.wasp.ts`](../wasp/main.wasp.ts) (registracija operacija i njihovih entiteta), [`wasp/src/operations/koncertQueries.ts`](../wasp/src/operations/koncertQueries.ts) (`dohvatiKoncert`), [`wasp/src/operations/prijave.ts`](../wasp/src/operations/prijave.ts) (`prijaviNaKoncert`, `napraviQrKod`),  [`wasp/src/operations/pomocno.ts`](../wasp/src/operations/pomocno.ts) (`zauzetoWhere`, `izracunajStanjeButton`) i [`wasp/src/pages/ConcertDetailPage.jsx`](../wasp/src/pages/ConcertDetailPage.jsx).

**Odgovornosti.** Upit (`query`) `dohvatiKoncert` čita koncert s mjestom održavanja i izvođačima, izračunava broj slobodnih mjesta, dohvaća aktivnu prijavu trenutnog korisnika i vraća stanje gumba za prijavu. QR kod vraća samo vlasniku prijave. Akcija (`action`) `prijaviNaKoncert` provjerava korisnika i ulazne podatke, a zatim u jednoj transakciji zaključava redak koncerta, provjerava stanje, vrijeme početka, slobodna mjesta i postojeću prijavu te stvara `PrijaviNaKoncert` s QR kodom iz `crypto.randomBytes`.

Modul `pomocno.ts` sadrži pravila koja dijele operacije: `zauzetoWhere` određuje koje prijave zauzimaju mjesto (sve osim otkazanih), a `izracunajStanjeButton` određuje stanje gumba. Stranica `ConcertDetailPage` koristi obje operacije. Prisma modeli opisuju podatke i veze te ne sadrže metode, pa se pravila domene nalaze u operacijama i pomoćnom modulu.

**Uloga Prisma ORM-a.** Prisma je deklarativni ORM ugrađen u radni okvir Wasp i služi kao jedini sloj za pristup PostgreSQL bazi podataka. U datoteci [`wasp/schema.prisma`](../wasp/schema.prisma) definiraju se modeli, veze i nabrojani tipovi, iz kojih Prisma generira tipizirani klijent (`@prisma/client`). Wasp te modele automatski izlaže poslužiteljskim operacijama putem `context.entities` (npr. `context.entities.Koncert`, `context.entities.PrijavaNaKoncert`), pa se standardni CRUD upiti i transakcije izvršavaju uz potpunu tipsku sigurnost u TypeScriptu bez ručno pisanih repozitorijskih klasa. Promjene sheme prate se Prisma migracijama u [`wasp/migrations/`](../wasp/migrations/), dok se specifična ograničenja baze koja Prisma shema ne izražava izravno (poput okidača, `CHECK` ograničenja, djelomičnih jedinstvenih indeksa i eksplicitnog zaključavanja redaka `FOR UPDATE`) provode u SQL migracijama i sirovim upitima unutar transakcija.

## 4.4 Ponašanje tijekom izvođenja

**Cilj:** Objasniti jednu važnu interakciju među dijelovima koji se izvode i životni ciklus jednog smislenog objekta. Odaberite primjere koji otkrivaju odluke ili neuspješne putove umjesto izrade dijagrama za svaku CRUD radnju.

### 4.4.1 Reprezentativni UML sekvencijski dijagram

**Cilj:** Prikazati redoslijed poruka za jedan reprezentativni scenarij i odgovore na važnu alternativu.

**Scenarij:** Prijava na koncert (UC-008)  

![Sekvencijski dijagram prijave na koncert](./assets/diagrams/4-4-sonar-prijava-na-koncert-SD.svg)

**Slika 4.4. Sekvencijski dijagram prijave na koncert**

**PlantUML izvor:** [izvor](./puml/4-4-sonar-prijava-na-koncert-SD.puml)

`alt` grane odgovaraju provjerama u akciji `prijaviNaKoncert` ([`prijave.ts`](../wasp/src/operations/prijave.ts)): neprijavljeni korisnik dobiva 401, račun koji nije aktivan 403, a koncert bez otvorenih prijava, koncert koji je već počeo, popunjen koncert i ponovljena prijava istog korisnika završavaju s 409. U svim tim slučajevima transakcija se poništava i ništa se ne sprema, a `ApplyBox` prikazuje poruku ispod gumba. Zaključavanje retka koncerta (`SELECT ... FOR UPDATE`) prije brojanja prijava ključno je za NF-07: istodobne prijave na isti koncert obrađuju se jedna za drugom, pa svaka broji prijave koje su prethodne već upisale i broj prijava ne može premašiti broj mjesta, čak ni kad se više slušatelja prijavi u istoj sekundi za posljednje slobodno mjesto.

### 4.4.2 Reprezentativni UML dijagram stanja

**Cilj:** Prikazati važna stanja jednog domenskog objekta ili eksplicitno upravljanog načina rada sustava te događaje ili uvjete koji ih mijenjaju.

na čekanju: 2. ciklus

## 4.5 Zapisi arhitekturnih odluka

**Cilj:** Sačuvati razloge i obrazložiti odabrane važne arhitekturne odluke kada tablica u odjelku 4.1 nije dovoljna za očuvanje konteksta, razmatranih alternativa i prihvaćenih kompromisa.

Napišite nekoliko ADR-a za važne odluke čije obrazloženje, alternative i kompromis treba sačuvati. Ostale arhitekturne odluke dovoljno je zabilježiti u tablici.

**Detaljni zapis arhitekturne odluke (engl. Architecture Decision Record, ADR), kada odluka zahtijeva dodatno objašnjenje:**

### ADR-001: Dodavanje izvođača iz MusicBrainza (UC-014)

**Status:** prihvaćeno 18. 12. 2026. Implementirano: pretraga kandidata u #82, a spremanje, pozadinski dohvat i sučelje u #89 (oba pod #63).

**Kontekst:** Izvođač se u bazi identificira MBID-om, koji je primarni ključ tablice `Izvodjac`. Redak se zato ne može stvoriti dok ne znamo koji je to izvođač u MusicBrainzu. MusicBrainz dopušta otprilike jedan zahtjev u sekundi, a dohvat albuma, pjesama i oznaka jednog izvođača traje predugo za jedan HTTP zahtjev.

**Odluka:** Dodavanje ima dva koraka. (1) Akcija `pretraziMusicBrainz` vraća do 5 kandidata i korisnik bira jednoga. (2) Odabrani izvođač sprema se sa stanjem `U_OBRADI`, a albumi, pjesme i oznake dohvaćaju se u pozadinskom zadatku s razmakom od 1,1 s između poziva. Zadatak završava stanjem `DOHVACEN` ili `NEUSPJELO`.

**Razmatrane alternative:** (a) automatski uzeti prvi rezultat: rizik pogrešnog izvođača kod istoimenih; (b) dohvat u istom zahtjevu: istek vremena i blokirano sučelje; (c) ručno pokretanje skripte `importKatalog`: korisnik ne može sam zatražiti izvođača.

**Posljedice:** Korisnik dobiva točnog izvođača i brz odgovor, ali mora proći dva koraka. Sučelje mora prikazati stanja `U_OBRADI` i `NEUSPJELO`, a zadatak mora obraditi greške i ponavljanje.

### ADR-002: Izračun preporuka kao Wasp job (F-017 do F-020)

**Status:** prihvaćeno 19. 12. 2026. Izračun još nije implementiran.

**Kontekst:** Preporuke se računaju unaprijed, jednom na sat, i spremaju s razlogom (F-020, NF-05). Zahtjevi F-017 i F-019 opisuju pravilo (podudaranje oznaka, popularnost kao dodatni kriterij, polazište iz registracije za nove korisnike), a ne model strojnog učenja. Očekuju se stotine korisnika (AS-03). Prvotni plan predviđao je zaseban Python servis, što je imalo smisla jer su preporuke trebale biti veći dio projekta, no nakon pojednostavljenja tog dijela opsega (14. 10. 2026.) preporuke su pravilo nad oznakama i više ne opravdavaju dodatni servis.

**Odluka:** Izračun je Wasp job (izvršitelj PgBoss, raspored `0 * * * *`) napisan u TypeScriptu. Za svakog korisnika gradi profil oznaka iz izvođača koje prati, visoko ocijenjenih i označenih sa „sviđa mi se” stavki i iz odabira pri registraciji, boduje izvođače koje ne prati i u transakciji zamjenjuje njegove zapise u tablici `Preporuka` (najviše 20 do 50, s razlogom). Algoritam je iza sučelja `StrategijaPreporuka`, pa se može zamijeniti (C-04).

**Razmatrane alternative:** (a) zaseban Python servis (FastAPI) nad istom bazom: dodatni servis, druga veza s bazom i duplirani model podataka bez koristi za pravilo ovakve složenosti; (b) zadatak koji pokreće vanjski planer (Render Cron, GitHub Actions) i piše u bazu: dodatna infrastruktura i tajne izvan aplikacije; (c) izračun pri svakom prikazu: protivno NF-05.

**Posljedice:** Jedan jezik, jedan deploy i testovi u istom CI-ju. Job se izvodi u procesu poslužitelja, pa izračun troši njegovo vrijeme i ne radi dok aplikacija ne radi (vidi 4.1); za stotine korisnika to je prihvatljivo, ali trajanje treba izmjeriti (AS-03). Korištenje PgBossa na Neonu treba provjeriti pri implementaciji.

### ADR-003: ListenBrainz umjesto Last.fma za oznake i popularnost novih izvođača (F-009)

**Status:** prihvaćeno 22. 12. 2026. Dopunjuje ADR-001. Implementirano u #63.

**Kontekst:** Početni katalog uvezen je skriptom iz MusicBrainza i Last.fma, a pozadinski dohvat novog izvođača (ADR-001) trebao je koristiti iste izvore. Pri ispitivanju 22. 12. 2026. Last.fm je za naš API ključ na pozive `artist.getinfo`, `artist.gettoptags` i `artist.search` vratio grešku 33 („Pro Required”): vlasnik ključa mora imati aktivnu Pro pretplatu. Zato Last.fm ne možemo koristiti za nove izvođače.

**Odluka:** Albumi i pjesme i dalje dolaze s MusicBrainza. Oznake (`GET /1/metadata/artist`, težina je brojač oznake podijeljen s najvećim brojačem, pa je najjača oznaka 1) i broj različitih slušatelja (`POST /1/popularity/artist`, polje `total_user_count`) dolaze s ListenBrainza, koji radi bez ključa. Popularnost se računa istom logaritamskom formulom kao pri uvozu (0,05 do 1), s granicama izračunatima na početnih 125 izvođača: 1 i 461 120 korisnika. Izvođač bez podataka u ListenBrainzu dobiva 0,05. Početni katalog ostaje kakav jest.

**Razmatrane alternative:** (a) Last.fm Pro pretplata: trošak i ključ vezan uz račun jednog člana tima; (b) samo MusicBrainz (`inc=genres+tags`): nema broja slušatelja, pa nema popularnosti, a MusicBrainz je pri ispitivanju bio preopterećen; (c) novi izvođači bez popularnosti (0): ne sudjeluju u rangiranju; (d) ponovni uvoz svih 125 izvođača s ListenBrainza: mijenja postojeće podatke i seed.

**Posljedice:** Na Renderu nije potreban tajni ključ za ovaj dohvat. U bazi su dva izvora: popularnost početnih izvođača dolazi s Last.fma, a novih s ListenBrainza. Na 124 od 125 izvođača početnog kataloga rangiranja se slažu (Pearsonova korelacija između ln(broja korisnika) i postojeće popularnosti iznosi 0,93), ali vrijednosti nisu identične, a oznake su MusicBrainzov skup pa se težine razlikuju od Last.fm težina. ListenBrainz nema ugovorenu dostupnost, a dopušta najviše jedan poziv u sekundi po aplikaciji (429 pri prekoračenju) i traži User-Agent s kontaktom, pa pozive šaljemo u redu s razmakom od 1,1 s, kao kod MusicBrainza. Footer s izvorima treba nadopuniti.

TODO: ADR pišite samo za odluku čije će obrazloženje ostati važno i nakon promjene implementacije. Značajna promjena odluke može se zabilježiti novim ADR-om koji zamjenjuje stari; rutinski odabiri alata ne trebaju detaljne zapise. Promjene dogovorenog opsega pripadaju zahtjevima i njihovoj povijesti promjena; povratna informacija o zadatku ostaje uz odgovarajući zadatak.

## 4.6 Zajednička pravila oblikovanja (engl. Cross-cutting concerns)

**Cilj:** Prepoznati i opisati globalna pravila i mehanizme oblikovanja koji se primjenjujuju u više dijelova aplikacije, navesti gdje se planira primijeniti i ažurirati objašnjenje kako implementacija poprima konačan oblik. Uključite samo pravila koja su važna za ovaj projekt.

**Implementirani mehanizmi:** na čekanju: 2. ciklus

## 4.7 Arhitekturni rizici i tehnički dug

**Cilj:** Navesti stvarne tehničke ili domenske rizike i svjesno prihvaćene kompromise oblikovanja, njihove posljedice i način na koji ih tim obrađuje.

**Tehnički rizici i dug**

| Rizik ili kompromis | Posljedica | Odgovor na rizik  |
| --- | --- | --- |
| *Npr. Pohrana slika u lokalni file sustav* | *Pri ponovnom pokretanju kontejnera slike će biti izgubljene.* | *Prihvaćeni tehnički dug za demo verziju. U budućnosti planirana migracija na S3 (AWS).* |
| *Npr. Nepostojanje paginacije na API-ju* | *Moguće usporenje klijenta pri dohvaćanju velike količine podataka iz baze.* | *Ograničen broj testnih unosa. Dodavanje paginacije ostavljeno za sljedeću iteraciju.* |
|  |  |  |

**Poslovni ili domenski rizici, ako su značajni**

| Rizik | Posljedica | Odgovor na rizik |
| --- | --- | --- |
| **Jedna instanca aplikacije obrađuje prijave** | Kvar poslužitelja (hostinga) privremeno onemogućuje nove prijave. | Prihvaćeno u okviru ograničenja projekta za kolegij; tim ne tvrdi da postoji automatsko prebacivanje na pričuvni sustav (failover). |
| **Nedostupnost vanjskke kartografske usluge** | Prikaz karte može prestati raditi iako su pohranjene prijave u bazi i dalje dostupne. | Implementirana je korisniku vidljiva poruka o pogrešci uz alternativu pregleda prijava u tekstualnom obliku. |
|  |  |  |

---


>**Završna provjera:** Usporedite dijagrame komponenata, podataka, razreda, sekvencijski dijagram i dijagram stanja s implementiranim kodom, ponašanjem aplikacije i stvarnim razmještajem. Ažurirajte zastarjele opise oblikovanja i objasnite svaku važnu razliku koja ostaje; poveznice na odgovarajući kod ili ispitivanja korisne su kada odgovaraju na konkretno pitanje.
