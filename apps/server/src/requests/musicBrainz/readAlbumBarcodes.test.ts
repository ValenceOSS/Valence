import { describe, expect, it, vi } from "vitest";
import { readAlbumBarcodes } from "@ValenceServer/requests/musicBrainz/readAlbumBarcodes";
import { readAlbumFacts } from "@ValenceServer/requests/musicBrainz/readAlbumFacts";

const RELEASES = {
  "release-count": 4,
  releases: [
    { barcode: "0756786615", date: "2017-06-09" },
    { barcode: "4050538279", date: "2017-06-02" },
    { barcode: "", date: "2017-01-01" },
    { barcode: "0756786615", date: "2018-01-01" },
    { barcode: null, date: null },
  ],
};

describe("readAlbumBarcodes", () => {
  it("reads each edition’s barcode once, the first to come out first", async () => {
    const web = { json: vi.fn(() => Promise.resolve(RELEASES)) };

    expect(await readAlbumBarcodes(web, "rg-1")).toEqual(["4050538279", "0756786615"]);
  });

  it("reads none where MusicBrainz cannot be asked", async () => {
    expect(await readAlbumBarcodes({ json: () => Promise.resolve(null) }, "rg-1")).toEqual([]);
  });

  it("asks for the same releases the album’s label is read from, so the two share one request", async () => {
    const barcodes = vi.fn((_url: string) => Promise.resolve(RELEASES));
    const facts = vi.fn((_url: string) => Promise.resolve(RELEASES));

    await readAlbumBarcodes({ json: barcodes }, "rg-1");
    await readAlbumFacts({ json: facts }, "rg-1");

    expect(facts.mock.calls.map(([url]) => url)).toContain(barcodes.mock.calls[0]?.[0]);
  });
});
