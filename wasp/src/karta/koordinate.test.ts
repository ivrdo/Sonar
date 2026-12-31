import { expect, it } from "vitest";
import { parsirajKoordinate } from "./koordinate";

it("pretvara tekst u brojeve", () => {
  expect(parsirajKoordinate("45.8150,15.9819")).toEqual({
    lat: 45.815,
    lng: 15.9819,
  });
});

it.each(["", "45.8", "a,b", "45.8,", "95,15"])("odbija %j", (tekst) => {
  expect(parsirajKoordinate(tekst)).toBeNull();
});
