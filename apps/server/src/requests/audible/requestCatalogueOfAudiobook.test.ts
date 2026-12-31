import { describe, expect, it } from "vitest";
import { requestCatalogueOfAudiobook } from "@ValenceServer/requests/audible/requestCatalogueOfAudiobook";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";

const HAIL_MARY: AudiobookFound = {
  source: "audible",
  id: "B08G9PRS1K",
  asin: "B08G9PRS1K",
  title: "Project Hail Mary",
  subtitle: "A Novel",
  authors: ["Andy Weir"],
  narrators: ["Ray Porter"],
  series: null,
  year: 2021,
  runtimeSeconds: 970 * 60,
  language: "English",
  publisher: "Audible Studios",
  coverUrl: "https://m.media-amazon.com/images/I/hail-mary.jpg",
  isAbridged: false,
  overview: "A lone astronaut must save the earth.",
  genres: ["Science Fiction"],
};

describe("requestCatalogueOfAudiobook", () => {
  it("keeps what Audible says of the book, with the narration asked for", () => {
    expect(requestCatalogueOfAudiobook(HAIL_MARY)).toMatchObject({
      title: "Project Hail Mary",
      year: 2021,
      aliases: ["Project Hail Mary: A Novel"],
      overview: "A lone astronaut must save the earth.",
      posterUrl: "https://m.media-amazon.com/images/I/hail-mary.jpg",
      runtimeMinutes: 970,
      artist: "Andy Weir",
      isEnded: true,
      narrations: [
        {
          asin: "B08G9PRS1K",
          narrators: ["Ray Porter"],
          runtimeMinutes: 970,
          series: null,
          seriesPosition: null,
        },
      ],
    });
  });

  it("keeps the series and the place in it", () => {
    const found = requestCatalogueOfAudiobook({
      ...HAIL_MARY,
      series: { name: "The Expanse", position: 2 },
    });

    expect(found.narrations?.[0]).toMatchObject({ series: "The Expanse", seriesPosition: "2" });
  });

  it("says nothing of a length Audible does not know", () => {
    const found = requestCatalogueOfAudiobook({
      ...HAIL_MARY,
      runtimeSeconds: null,
      subtitle: null,
    });

    expect(found.runtimeMinutes).toBeNull();
    expect(found.aliases).toEqual([]);
    expect(found.narrations?.[0]?.runtimeMinutes).toBeNull();
  });
});
