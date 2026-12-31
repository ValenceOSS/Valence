import { describe, expect, it } from "vitest";
import { chartedTitles } from "@ValenceServer/requests/catalogue/chartedTitles";

const CHARTS = {
  albums: [
    { id: "apple:1", title: "Album", artist: "Artist", coverUrl: "https://example.test/a.jpg" },
  ],
  artists: [{ id: "apple:2", name: "Artist", pictureUrl: null }],
};

describe("chartedTitles", () => {
  it("lists the charted albums as titles that are not yet understood", () => {
    expect(chartedTitles(CHARTS, "album")).toEqual([
      {
        kind: "album",
        id: "apple:1",
        title: "Album",
        subtitle: "Artist",
        year: null,
        overview: null,
        posterUrl: "https://example.test/a.jpg",
      },
    ]);
  });

  it("lists the charted artists the same way", () => {
    expect(chartedTitles(CHARTS, "artist")).toEqual([
      {
        kind: "artist",
        id: "apple:2",
        title: "Artist",
        subtitle: null,
        year: null,
        overview: null,
        posterUrl: null,
      },
    ]);
  });
});
