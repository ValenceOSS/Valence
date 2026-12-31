import { describe, expect, it, vi } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { describeDeezerAlbum } from "@ValenceServer/music/web/deezer/describeDeezerAlbum";

const TRACKS = {
  "album/8085134/tracks": {
    data: [
      {
        id: 2,
        title: "Busy Earnin’",
        duration: 181,
        track_position: 2,
        disk_number: 1,
        preview: "https://cdnt-preview.dzcdn.net/b.mp3",
      },
      {
        id: 1,
        title: "The Heat",
        duration: 196,
        track_position: 1,
        disk_number: 1,
        preview: "",
      },
    ],
  },
};

describe("describeDeezerAlbum", () => {
  it("finds the album by a barcode where searching does not, and lists its songs in order, with their previews", async () => {
    const web = aWebThatAnswers({
      "album/upc:634904064761": { id: 8085134, title: "Jungle" },
      ...TRACKS,
      "album/8085134": {
        id: 8085134,
        title: "Jungle",
        label: "XL Recordings",
        genres: { data: [{ name: "Electro" }] },
      },
    });

    expect(
      await describeDeezerAlbum(web, {
        title: "Jungle",
        artistName: "Jungle",
        barcodes: () => Promise.resolve(["634904064761"]),
      }),
    ).toEqual({
      genres: ["Electro"],
      label: "XL Recordings",
      tracks: [
        { disc: 1, number: 1, title: "The Heat", seconds: 196, previewUrl: null },
        {
          disc: 1,
          number: 2,
          title: "Busy Earnin’",
          seconds: 181,
          previewUrl: "/api/music/catalogue/deezer-previews/2",
        },
      ],
    });
    expect(web.json).toHaveBeenCalledTimes(4);
  });

  it("searches by title and artist first, taking only the artist’s own, without reading barcodes", async () => {
    const barcodes = vi.fn(() => Promise.resolve(["111111111"]));
    const web = aWebThatAnswers({
      "album/upc:": { error: { code: 800 } },
      "search/album": {
        data: [
          { id: 5, title: "Jungle", artist: { name: "Jungle Tribute Band" } },
          { id: 8085134, title: "Jungle (Deluxe Edition)", artist: { name: "Jungle" } },
        ],
      },
      ...TRACKS,
    });

    expect(
      (
        await describeDeezerAlbum(web, {
          title: "Jungle",
          artistName: "Jungle",
          barcodes,
        })
      )?.tracks,
    ).toHaveLength(2);
    expect(barcodes).not.toHaveBeenCalled();
  });

  it("does not take an album a barcode finds under another title", async () => {
    const web = aWebThatAnswers({
      "album/upc:": { id: 9, title: "Something Else" },
      "search/album": { data: [] },
    });

    expect(
      await describeDeezerAlbum(web, {
        title: "Jungle",
        artistName: "Jungle",
        barcodes: () => Promise.resolve(["111111111"]),
      }),
    ).toBeNull();
  });

  it("knows nothing of an album Deezer does not have", async () => {
    expect(
      await describeDeezerAlbum(aWebThatAnswers({}), {
        title: "Jungle",
        artistName: "Jungle",
        barcodes: () => Promise.resolve([]),
      }),
    ).toBeNull();
  });
});
