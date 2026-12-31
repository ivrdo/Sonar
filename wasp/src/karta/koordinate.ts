import type { Polozaj } from "./types";

export function parsirajKoordinate(tekst: string): Polozaj | null {
  const dijelovi = tekst.split(",");
  if (dijelovi.length !== 2 || dijelovi.some((d) => d.trim() === "")) {
    return null;
  }
  const lat = Number(dijelovi[0]);
  const lng = Number(dijelovi[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}
