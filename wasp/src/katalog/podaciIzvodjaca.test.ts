import { beforeEach, describe, expect, it, vi } from "vitest";
import { dohvatiAlbume, dohvatiPjesme } from "./dohvat";
import {
  dohvatiBrojKorisnika,
  dohvatiOznake,
  ListenBrainzGreska,
} from "./listenbrainz";
import { mbGet, MusicBrainzGreska } from "./musicbrainz";
import {
  dohvatiNazivIzvodjaca,
  skupiPodatkeIzvodjaca,
  ponoviPrivremeno,
} from "./podaciIzvodjaca";
import { KORISNICI_NAJVISE } from "./konfiguracija";

vi.mock("./dohvat", async (izvornik) => ({
  ...(await izvornik<typeof import("./dohvat")>()),
  dohvatiAlbume: vi.fn(),
  dohvatiPjesme: vi.fn(),
}));
vi.mock("./listenbrainz", async (izvornik) => ({
  ...(await izvornik<typeof import("./listenbrainz")>()),
  dohvatiBrojKorisnika: vi.fn(),
  dohvatiOznake: vi.fn(),
}));
vi.mock("./musicbrainz", async (izvornik) => ({
  ...(await izvornik<typeof import("./musicbrainz")>()),
  mbGet: vi.fn(),
}));

const MBID = "a74b1b7f-71a5-4011-9441-d0b5e4122711";

beforeEach(() => vi.resetAllMocks());

describe("skupiPodatkeIzvodjaca", () => {
  it("skuplja albume s pjesmama, oznake i popularnost", async () => {
    vi.mocked(dohvatiBrojKorisnika).mockResolvedValue(KORISNICI_NAJVISE);
    vi.mocked(dohvatiOznake).mockResolvedValue([{ naziv: "rock", tezina: 1 }]);
    vi.mocked(dohvatiAlbume).mockResolvedValue([
      { mbid: "a1", naziv: "Prvi", godina: 2020 },
      { mbid: "a2", naziv: "Drugi", godina: null },
    ]);
    vi.mocked(dohvatiPjesme).mockImplementation(async (albumMbid) =>
      albumMbid === "a1"
        ? [{ mbid: "p1", naziv: "Pjesma", trajanje: 200 }]
        : [],
    );

    const podaci = await skupiPodatkeIzvodjaca(MBID);

    expect(podaci.albumi.map((a) => [a.naziv, a.pjesme.length])).toEqual([
      ["Prvi", 1],
      ["Drugi", 0],
    ]);
    expect(podaci.oznake).toEqual([{ naziv: "rock", tezina: 1 }]);
    expect(podaci.popularnost).toBeCloseTo(1, 5);
  });

  it("izvođač bez podataka u ListenBrainzu dobiva popularnost 0,05, a dohvat uspijeva", async () => {
    vi.mocked(dohvatiBrojKorisnika).mockResolvedValue(null);
    vi.mocked(dohvatiOznake).mockResolvedValue([]);
    vi.mocked(dohvatiAlbume).mockResolvedValue([]);
    const podaci = await skupiPodatkeIzvodjaca(MBID);
    expect(podaci.popularnost).toBeCloseTo(0.05, 5);
    expect(podaci.albumi).toEqual([]);
  });

  it("ne zove MusicBrainz kad ListenBrainz javi grešku", async () => {
    vi.mocked(dohvatiBrojKorisnika).mockRejectedValue(
      new ListenBrainzGreska("ListenBrainz je vratio 500."),
    );
    await expect(skupiPodatkeIzvodjaca(MBID)).rejects.toBeInstanceOf(
      ListenBrainzGreska,
    );
    expect(dohvatiAlbume).not.toHaveBeenCalled();
  });
});

describe("dohvatiNazivIzvodjaca", () => {
  it("vraća naziv iz MusicBrainza", async () => {
    vi.mocked(mbGet).mockResolvedValue({ name: "Radiohead" });
    expect(await dohvatiNazivIzvodjaca(MBID)).toBe("Radiohead");
    expect(mbGet).toHaveBeenCalledWith(`/artist/${MBID}?fmt=json`);
  });

  it("odbija neispravan MBID bez poziva MusicBrainza", async () => {
    await expect(dohvatiNazivIzvodjaca("nije-mbid")).rejects.toThrow(
      "Neispravan MBID",
    );
    expect(mbGet).not.toHaveBeenCalled();
  });
});

describe("ponoviPrivremeno", () => {
  it("ponavlja kod privremenih grešaka i vraća rezultat", async () => {
    const poziv = vi
      .fn()
      .mockRejectedValueOnce(new MusicBrainzGreska("zauzet", true))
      .mockRejectedValueOnce(new ListenBrainzGreska("429"))
      .mockResolvedValue("ok");
    expect(await ponoviPrivremeno(poziv, 3, 0)).toBe("ok");
    expect(poziv).toHaveBeenCalledTimes(3);
  });

  it("odustaje nakon zadanog broja pokušaja", async () => {
    const poziv = vi.fn().mockRejectedValue(new MusicBrainzGreska("zauzet"));
    await expect(ponoviPrivremeno(poziv, 3, 0)).rejects.toBeInstanceOf(
      MusicBrainzGreska,
    );
    expect(poziv).toHaveBeenCalledTimes(3);
  });

  it("ne ponavlja greške koje nisu privremene", async () => {
    const poziv = vi.fn().mockRejectedValue(new Error("loš podatak"));
    await expect(ponoviPrivremeno(poziv, 3, 0)).rejects.toThrow("loš podatak");
    expect(poziv).toHaveBeenCalledTimes(1);
  });

  it.each([
    new MusicBrainzGreska("nema", false, 404),
    new ListenBrainzGreska("loš zahtjev", 400),
  ])("ne ponavlja grešku klijenta (%#)", async (greska) => {
    const poziv = vi.fn().mockRejectedValue(greska);
    await expect(ponoviPrivremeno(poziv, 3, 0)).rejects.toBe(greska);
    expect(poziv).toHaveBeenCalledTimes(1);
  });

  it("ponavlja grešku 429 i greške servera (5xx)", async () => {
    const poziv = vi
      .fn()
      .mockRejectedValueOnce(new ListenBrainzGreska("429", 429))
      .mockRejectedValueOnce(
        new MusicBrainzGreska("greška servera", false, 500),
      )
      .mockResolvedValue("ok");
    expect(await ponoviPrivremeno(poziv, 3, 0)).toBe("ok");
    expect(poziv).toHaveBeenCalledTimes(3);
  });
});
