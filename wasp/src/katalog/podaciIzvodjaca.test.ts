import { beforeEach, describe, expect, it, vi } from "vitest";
import { dohvatiAlbume, dohvatiPjesme } from "./dohvat";
import { dohvatiOznake, dohvatiSlusatelje, LastFmGreska } from "./lastfm";
import { mbGet } from "./musicbrainz";
import {
  dohvatiNazivIzvodjaca,
  skupiPodatkeIzvodjaca,
  SLUSATELJI_NAJMANJE,
  SLUSATELJI_NAJVISE,
} from "./podaciIzvodjaca";

vi.mock("./dohvat", async (izvornik) => ({
  ...(await izvornik<typeof import("./dohvat")>()),
  dohvatiAlbume: vi.fn(),
  dohvatiPjesme: vi.fn(),
}));
vi.mock("./lastfm", async (izvornik) => ({
  ...(await izvornik<typeof import("./lastfm")>()),
  dohvatiOznake: vi.fn(),
  dohvatiSlusatelje: vi.fn(),
}));
vi.mock("./musicbrainz", async (izvornik) => ({
  ...(await izvornik<typeof import("./musicbrainz")>()),
  mbGet: vi.fn(),
}));

const MBID = "a74b1b7f-71a5-4011-9441-d0b5e4122711";

beforeEach(() => vi.resetAllMocks());

describe("skupiPodatkeIzvodjaca", () => {
  it("skuplja albume s pjesmama, oznake i popularnost", async () => {
    vi.mocked(dohvatiSlusatelje).mockResolvedValue(SLUSATELJI_NAJVISE);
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

  it("izvođač ispod donje granice dobiva popularnost 0,05", async () => {
    vi.mocked(dohvatiSlusatelje).mockResolvedValue(SLUSATELJI_NAJMANJE - 100);
    vi.mocked(dohvatiOznake).mockResolvedValue([]);
    vi.mocked(dohvatiAlbume).mockResolvedValue([]);
    const podaci = await skupiPodatkeIzvodjaca(MBID);
    expect(podaci.popularnost).toBeCloseTo(0.05, 5);
  });

  it("ne zove MusicBrainz kad Last.fm ne zna izvođača", async () => {
    vi.mocked(dohvatiSlusatelje).mockRejectedValue(
      new LastFmGreska("Last.fm: Artist not found"),
    );
    await expect(skupiPodatkeIzvodjaca(MBID)).rejects.toBeInstanceOf(
      LastFmGreska,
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
