// PRIVREMENO: naslovnice iz mape dizajn dok baza nema prave slike
export const NASLOVNICE = [
  "/dizajn/naslovnice/valovi.svg",
  "/dizajn/naslovnice/prvi-val.svg",
  "/dizajn/naslovnice/plima.svg",
  "/dizajn/naslovnice/kratki-spoj.svg",
  "/dizajn/naslovnice/bez-mjeseca.svg",
  "/dizajn/naslovnice/sidriste.svg",
  "/dizajn/naslovnice/demo-2019.svg",
  "/dizajn/naslovnice/uzivo-u-tvornici.svg",
];

// Isti album uvijek dobiva istu naslovnicu, na stranici izvođača i na svojoj stranici
export function naslovnicaAlbuma(sifAlbum: number): string {
  return NASLOVNICE[sifAlbum % NASLOVNICE.length];
}

// Trajanje u sekundama kao "4:12" (prazno ako trajanje nije poznato)
export function trajanjeTekst(sekunde: number | null): string {
  if (!sekunde) return "";
  const minute = Math.floor(sekunde / 60);
  const sek = String(sekunde % 60).padStart(2, "0");
  return `${minute}:${sek}`;
}
