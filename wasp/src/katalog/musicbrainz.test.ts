import { afterEach, describe, expect, it, vi } from "vitest";
import { MusicBrainzGreska, pretraziIzvodjace } from "./musicbrainz";

afterEach(() => vi.unstubAllGlobals());

describe("pretraziIzvodjace", () => {
  it("pretvara odgovor MusicBrainza u kandidate", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          artists: [
            {
              id: "abc",
              name: "Radiohead",
              score: 100,
              country: "GB",
              type: "Group",
              disambiguation: "",
            },
          ],
        }),
      }),
    );
    expect(await pretraziIzvodjace("Radiohead")).toEqual([
      {
        mbid: "abc",
        naziv: "Radiohead",
        drzava: "GB",
        opis: "Group",
        rezultat: 100,
      },
    ]);
  });

  it("baca MusicBrainzGreska kad MusicBrainz vrati grešku", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }),
    );
    await expect(pretraziIzvodjace("x")).rejects.toBeInstanceOf(
      MusicBrainzGreska,
    );
  });
});
