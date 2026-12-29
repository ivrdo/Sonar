import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dohvatiBrojKorisnika,
  dohvatiOznake,
  ListenBrainzGreska,
  popularnostIzKorisnika,
} from "./listenbrainz";

const MBID = "a74b1b7f-71a5-4011-9441-d0b5e4122711";

function odgovor(tijelo: unknown, ok = true, status = 200) {
  return { ok, status, json: async () => tijelo };
}

function html() {
  return {
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError(
        "Unexpected token '<', \"<!DOCTYPE \"... is not valid JSON",
      );
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("dohvatiOznake", () => {
  it("normalizira nazive, računa težinu prema najjačoj oznaci i spaja duplikate", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        odgovor([
          {
            tag: {
              artist: [
                { tag: "Rock", count: 4 },
                { tag: " rock ", count: 2 },
                { tag: "usa", count: 2 },
                { tag: "bez glasova", count: 0 },
              ],
            },
          },
        ]),
      ),
    );
    expect(await dohvatiOznake(MBID)).toEqual([
      { naziv: "rock", tezina: 1 },
      { naziv: "usa", tezina: 0.5 },
    ]);
  });

  it("vraća prazan popis kad izvođač nema oznaka", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(odgovor([{}])));
    expect(await dohvatiOznake(MBID)).toEqual([]);
  });

  it("odbija neispravan MBID bez poziva", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(dohvatiOznake("nije-mbid")).rejects.toThrow("Neispravan MBID");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("dohvatiBrojKorisnika", () => {
  it("vraća broj korisnika i šalje POST sa popisom MBID-ova", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(odgovor([{ total_user_count: 296938 }]));
    vi.stubGlobal("fetch", fetchMock);
    expect(await dohvatiBrojKorisnika(MBID)).toBe(296938);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.listenbrainz.org/1/popularity/artist",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ artist_mbids: [MBID] }),
      }),
    );
  });

  it("vraća null kad ListenBrainz nema podataka", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(odgovor([{ total_user_count: null }])),
    );
    expect(await dohvatiBrojKorisnika(MBID)).toBeNull();
  });

  it("baca ListenBrainzGreska kad servis vrati grešku ili nije dostupan", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(odgovor({}, false, 500)));
    await expect(dohvatiBrojKorisnika(MBID)).rejects.toBeInstanceOf(
      ListenBrainzGreska,
    );
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("mreža")));
    await expect(dohvatiBrojKorisnika(MBID)).rejects.toBeInstanceOf(
      ListenBrainzGreska,
    );
  });
});

describe("popularnostIzKorisnika", () => {
  it("daje 0,05 na donjoj, 1 na gornjoj granici i sredinu u geometrijskoj sredini", () => {
    expect(popularnostIzKorisnika(1, 1, 1_000_000)).toBeCloseTo(0.05, 5);
    expect(popularnostIzKorisnika(1_000_000, 1, 1_000_000)).toBeCloseTo(1, 5);
    expect(popularnostIzKorisnika(1000, 1, 1_000_000)).toBeCloseTo(0.525, 3);
  });

  it("ograničava vrijednosti izvan granica, bez podataka daje 0,05 i odbija loše granice", () => {
    expect(popularnostIzKorisnika(5_000_000, 1, 1_000_000)).toBeCloseTo(1, 5);
    expect(popularnostIzKorisnika(null, 1, 1_000_000)).toBe(0.05);
    expect(() => popularnostIzKorisnika(5, 1000, 1000)).toThrow(RangeError);
  });
});

describe("odgovor koji nije JSON", () => {
  it("ponavlja poziv kad stigne HTML i vraća rezultat", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(html())
      .mockResolvedValue(odgovor([{ total_user_count: 1234 }]));
    vi.stubGlobal("fetch", fetchMock);
    expect(await dohvatiBrojKorisnika(MBID)).toBe(1234);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  }, 10_000);

  it("nakon tri odgovora koji nisu JSON baca ListenBrainzGreska sa statusom 502", async () => {
    const fetchMock = vi.fn().mockResolvedValue(html());
    vi.stubGlobal("fetch", fetchMock);
    const greska = await dohvatiOznake(MBID).catch((e) => e);
    expect(greska).toBeInstanceOf(ListenBrainzGreska);
    expect(greska.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  }, 10_000);
});
