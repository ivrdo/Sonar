import { beforeEach, describe, expect, it, vi } from "vitest";
import { dohvatiAlbume, dohvatiPjesme, jeMbid } from "./dohvat";
import { mbGet } from "./musicbrainz";

vi.mock("./musicbrainz", () => ({ mbGet: vi.fn() }));

const MBID = "a74b1b7f-71a5-4011-9441-d0b5e4122711";

beforeEach(() => vi.mocked(mbGet).mockReset());

describe("dohvatiAlbume", () => {
  it("uzima samo studijske albume, najnovije prve, najviše tri", async () => {
    vi.mocked(mbGet).mockResolvedValueOnce({
      "release-group-count": 5,
      "release-groups": [
        {
          id: "g1",
          title: "Stari",
          "first-release-date": "1999-05-01",
          "secondary-types": [],
        },
        {
          id: "g2",
          title: "Novi",
          "first-release-date": "2020",
          "secondary-types": [],
        },
        {
          id: "g3",
          title: "Uživo",
          "first-release-date": "2021-01-01",
          "secondary-types": ["Live"],
        },
        { id: "g4", title: "Bez godine", "secondary-types": [] },
        {
          id: "g5",
          title: "Srednji",
          "first-release-date": "2010-03-03",
          "secondary-types": [],
        },
      ],
    });
    const albumi = await dohvatiAlbume(MBID);
    expect(albumi.map((a) => a.naziv)).toEqual(["Novi", "Srednji", "Stari"]);
    expect(albumi[0].godina).toBe(2020);
  });

  it("odbija neispravan MBID bez poziva MusicBrainza", async () => {
    await expect(dohvatiAlbume("nije-mbid")).rejects.toThrow("Neispravan MBID");
    expect(mbGet).not.toHaveBeenCalled();
  });
});

describe("dohvatiPjesme", () => {
  it("pretvara trajanje u sekunde i preskače zapise bez snimke", async () => {
    vi.mocked(mbGet).mockResolvedValueOnce({
      releases: [
        {
          media: [
            {
              tracks: [
                { title: "Prva", length: 252000, recording: { id: "r1" } },
                { title: "Bez snimke" },
                { title: "Druga", length: null, recording: { id: "r2" } },
              ],
            },
          ],
        },
      ],
    });
    expect(await dohvatiPjesme(MBID)).toEqual([
      { mbid: "r1", naziv: "Prva", trajanje: 252 },
      { mbid: "r2", naziv: "Druga", trajanje: null },
    ]);
  });

  it("vraća prazan popis kad album nema službeno izdanje", async () => {
    vi.mocked(mbGet).mockResolvedValueOnce({ releases: [] });
    expect(await dohvatiPjesme(MBID)).toEqual([]);
  });
});

describe("jeMbid", () => {
  it("prepoznaje valjan i nevaljan MBID", () => {
    expect(jeMbid(MBID)).toBe(true);
    expect(jeMbid("../artist")).toBe(false);
    expect(jeMbid(42)).toBe(false);
  });
});
