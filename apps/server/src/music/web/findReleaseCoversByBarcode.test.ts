import { describe, expect, it, vi } from "vitest";
import { findReleaseCoversByBarcode } from "@ValenceServer/music/web/findReleaseCoversByBarcode";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

const ISLES = "32d2437b-3975-4445-a5b3-b4e6ceb35fd9";

const WAIT = "8a103b36-a632-425f-8980-da934b0c1eb3";

const RELEASES: JsonValue = {
  releases: [
    { id: ISLES, title: "Isles", barcode: "4050538660226", "artist-credit": [{ name: "Bicep" }] },
    {
      id: WAIT,
      title: "If You Wait",
      barcode: "0886443917626",
      "artist-credit": [{ name: "London Grammar" }],
    },
  ],
};

const COLLECTIONS: JsonValue = {
  results: [
    {
      wrapperType: "collection",
      collectionName: "Isles",
      artistName: "Bicep",
      artworkUrl100: "https://is1-ssl.mzstatic.com/image/thumb/a/isles.jpg/100x100bb.jpg",
    },
    {
      wrapperType: "collection",
      collectionName: "Something Else",
      artistName: "London Grammar",
      artworkUrl100: "https://is1-ssl.mzstatic.com/image/thumb/a/else.jpg/100x100bb.jpg",
    },
  ],
};

const aWeb = () => {
  const json = vi.fn((url: string) =>
    Promise.resolve(url.includes("musicbrainz.org") ? RELEASES : COLLECTIONS),
  );

  return { json };
};

describe("findReleaseCoversByBarcode", () => {
  it("finds many releases’ covers in one request to MusicBrainz and one to Apple", async () => {
    const web = aWeb();

    const covers = await findReleaseCoversByBarcode(web, [ISLES, WAIT]);

    expect(covers.get(ISLES)).toBe(
      "https://is1-ssl.mzstatic.com/image/thumb/a/isles.jpg/1200x1200cc.jpg",
    );
    expect(web.json).toHaveBeenCalledTimes(2);
    expect(web.json.mock.calls[0]?.[0]).toContain(`reid%3A${ISLES}%20OR%20reid%3A${WAIT}`);
    expect(web.json.mock.calls[1]?.[0]).toBe(
      "https://itunes.apple.com/lookup?upc=4050538660226,0886443917626",
    );
  });

  it("takes no cover from an album called something else, whatever its barcode", async () => {
    expect((await findReleaseCoversByBarcode(aWeb(), [ISLES, WAIT])).has(WAIT)).toBe(false);
  });

  it("gives an album and a single of one name each their own cover, and a standard edition its own", async () => {
    const album = "00000000-0000-4000-8000-00000000000a";
    const single = "00000000-0000-4000-8000-00000000000b";
    const standard = "00000000-0000-4000-8000-00000000000c";
    const art = (name: string) => `https://is1-ssl.mzstatic.com/image/thumb/${name}/100x100bb.jpg`;
    const web = {
      json: vi.fn((url: string) =>
        Promise.resolve(
          url.includes("musicbrainz.org")
            ? {
                releases: [
                  {
                    id: album,
                    title: "Echoes",
                    barcode: "00000000001",
                    "artist-credit": [{ name: "An Act" }],
                    "release-group": { "primary-type": "Album" },
                  },
                  {
                    id: single,
                    title: "Echoes",
                    barcode: "00000000002",
                    "artist-credit": [{ name: "An Act" }],
                    "release-group": { "primary-type": "Single" },
                  },
                  {
                    id: standard,
                    title: "Quiet",
                    barcode: "00000000003",
                    "artist-credit": [{ name: "An Act" }],
                    "release-group": { "primary-type": "Album" },
                  },
                ],
              }
            : {
                results: [
                  {
                    wrapperType: "collection",
                    collectionName: "Echoes - Single",
                    artistName: "An Act",
                    artworkUrl100: art("single"),
                  },
                  {
                    wrapperType: "collection",
                    collectionName: "Echoes",
                    artistName: "An Act",
                    artworkUrl100: art("album"),
                  },
                  {
                    wrapperType: "collection",
                    collectionName: "Quiet (Deluxe Edition)",
                    artistName: "An Act",
                    artworkUrl100: art("deluxe"),
                  },
                  {
                    wrapperType: "collection",
                    collectionName: "Quiet",
                    artistName: "An Act",
                    artworkUrl100: art("standard"),
                  },
                ],
              },
        ),
      ),
    };

    const covers = await findReleaseCoversByBarcode(web, [album, single, standard]);

    expect(covers.get(album)).toContain("/album/");
    expect(covers.get(single)).toContain("/single/");
    expect(covers.get(standard)).toContain("/standard/");
  });

  it("leaves a release whose cover two albums fit as well as each other to be found on its own", async () => {
    const release = "00000000-0000-4000-8000-00000000000d";
    const web = {
      json: vi.fn((url: string) =>
        Promise.resolve(
          url.includes("musicbrainz.org")
            ? {
                releases: [
                  {
                    id: release,
                    title: "Echoes",
                    barcode: "00000000004",
                    "artist-credit": [{ name: "An Act" }],
                  },
                ],
              }
            : {
                results: [
                  {
                    wrapperType: "collection",
                    collectionName: "Echoes",
                    artistName: "An Act",
                    artworkUrl100: "https://a/1/100x100bb.jpg",
                  },
                  {
                    wrapperType: "collection",
                    collectionName: "Echoes",
                    artistName: "An Act",
                    artworkUrl100: "https://a/2/100x100bb.jpg",
                  },
                ],
              },
        ),
      ),
    };

    expect((await findReleaseCoversByBarcode(web, [release])).has(release)).toBe(false);
  });

  it("asks nothing for nothing worth asking about", async () => {
    const web = aWeb();

    expect((await findReleaseCoversByBarcode(web, ["not-a-release"])).size).toBe(0);
    expect(web.json).toHaveBeenCalledTimes(0);
  });
});
