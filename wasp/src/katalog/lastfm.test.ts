import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  dohvatiOznake,
  dohvatiSlusatelje,
  LastFmGreska,
  popularnostIzSlusatelja,
} from "./lastfm";

function odgovor(tijelo: unknown) {
  return { ok: true, status: 200, json: async () => tijelo };
}

beforeEach(() => vi.stubEnv("LASTFM_API_KEY", "testni-kljuc"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("dohvatiOznake", () => {
  it("normalizira nazive i težine te spaja duplikate", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        odgovor({
          toptags: {
            tag: [
              { name: "Rock", count: 100 },
              { name: " rock ", count: 40 },
              { name: "Indie", count: "55" },
              { name: "Nula", count: 0 },
            ],
          },
        }),
      ),
    );
    expect(await dohvatiOznake("abc")).toEqual([
      { naziv: "rock", tezina: 1 },
      { naziv: "indie", tezina: 0.55 },
      { naziv: "nula", tezina: 0 },
    ]);
  });
});

describe("dohvatiSlusatelje", () => {
  it("vraća broj slušatelja kao broj", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          odgovor({ artist: { stats: { listeners: "12345" } } }),
        ),
    );
    expect(await dohvatiSlusatelje("abc")).toBe(12345);
  });

  it("baca LastFmGreska kad Last.fm vrati grešku u tijelu odgovora", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(odgovor({ error: 6, message: "Artist not found" })),
    );
    await expect(dohvatiSlusatelje("abc")).rejects.toBeInstanceOf(LastFmGreska);
  });

  it("ne zove Last.fm bez ključa", async () => {
    vi.stubEnv("LASTFM_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(dohvatiSlusatelje("abc")).rejects.toBeInstanceOf(LastFmGreska);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("popularnostIzSlusatelja", () => {
  it("daje 0,05 na donjoj, 1 na gornjoj granici i sredinu u geometrijskoj sredini", () => {
    expect(popularnostIzSlusatelja(1000, 1000, 1_000_000)).toBeCloseTo(0.05, 5);
    expect(popularnostIzSlusatelja(1_000_000, 1000, 1_000_000)).toBeCloseTo(
      1,
      5,
    );
    expect(popularnostIzSlusatelja(31622.7766, 1000, 1_000_000)).toBeCloseTo(
      0.525,
      3,
    );
  });

  it("ograničava vrijednosti izvan granica i odbija neispravan ulaz", () => {
    expect(popularnostIzSlusatelja(10, 1000, 1_000_000)).toBeCloseTo(0.05, 5);
    expect(() => popularnostIzSlusatelja(0, 1000, 1_000_000)).toThrow(
      RangeError,
    );
    expect(() => popularnostIzSlusatelja(5000, 1000, 1000)).toThrow(RangeError);
  });
});
