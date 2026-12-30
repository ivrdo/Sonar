// KONFIGURACIJA DOHVATA PODATAKA

// Pravila kataloga i ograničenja vanjskih servisa na jednom mjestu.
// Namjerno nisu u env varijablama: moraju biti ista u razvoju i produkciji i ista kao pri početnom uvozu (scripts/importKatalog.ts), inače bi dva okruženja dala različite kataloge, a razmak između poziva je ograničenje iz uvjeta korištenja API-ja.
// Iznimka je User-Agent, koji se čita iz MB_USER_AGENT (wasp/.env.server).

// Pravila kataloga (ista kao u scripts/importKatalog.ts)
export const NAJVISE_ALBUMA = 3; // tri najnovija studijska albuma
export const VELICINA_STRANICE = 100; // MusicBrainz vraća najviše 100 po stranici
export const NAJVISE_STRANICA = 5; // najviše stranica albuma po izvođaču
export const GODINA_MIN = 1800; // godine izvan raspona smatramo neispravnima
export const GODINA_MAX = 2100;

// Popularnost: formula kao u početnom uvozu. Granice su broj slušatelja na ListenBrainzu za početnih 125 izvođača kataloga: najmanje 1, najviše Radiohead.
export const POPULARNOST_DNO = 0.05;
export const POPULARNOST_VRH = 1;
export const KORISNICI_NAJMANJE = 1;
export const KORISNICI_NAJVISE = 461_120;

// Vanjski servisi: MusicBrainz i ListenBrainz dopuštaju najviše jedan poziv u sekundi
export const RAZMAK_MS = 1100;
export const MB_TIMEOUT_MS = 10_000;
export const LB_TIMEOUT_MS = 30_000; // ListenBrainz zna odgovarati sporo (nekad oko 9 s)
export const POKUSAJA_ODGOVORA_LB = 3; // ListenBrainz ponekad vrati HTML umjesto JSON-a (status 200)

// Ponavljanje pozadinskog dohvata kod privremenih grešaka servisa
export const POKUSAJA_DOHVATA = 3;
export const CEKANJE_IZMEDU_POKUSAJA_MS = 20_000;

export const USER_AGENT =
  process.env.MB_USER_AGENT || "Sonar-FER-student/0.1 (sonarweb@net.hr)";
