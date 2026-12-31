import { describe, expect, it, vi } from "vitest";
import { catalogueForRequest } from "@ValenceServer/requests/catalogueForRequest";
import type { CatalogueSources } from "@ValenceServer/requests/catalogueForRequest";

const FACTS = { title: "Found", year: null };

/**
 * Catalogues that know everything.
 */
const sources = () => {
  const given = {
    describeForRequest: vi.fn<CatalogueSources["describeForRequest"]>(() =>
      Promise.resolve({
        ...FACTS,
        aliases: [],
        overview: null,
        posterUrl: null,
        runtimeMinutes: null,
        releaseDates: { theatrical: null, digital: null, physical: null },
        episodes: [],
        isEnded: false,
        artist: null,
        albums: [],
      }),
    ),
    describeMusicForRequest: vi.fn<CatalogueSources["describeMusicForRequest"]>(() =>
      Promise.resolve(null),
    ),
    describeBookForRequest: vi.fn<CatalogueSources["describeBookForRequest"]>(() =>
      Promise.resolve(null),
    ),
  };

  return given satisfies CatalogueSources;
};

describe("catalogueForRequest", () => {
  it("asks TMDB of films and series, and MusicBrainz of artists and albums", async () => {
    const asked = sources();

    await catalogueForRequest(asked, { kind: "series", tmdbId: 95396 });
    await catalogueForRequest(asked, { kind: "album", musicBrainzId: "wall" });

    expect(asked.describeForRequest).toHaveBeenCalledWith(95396, "series", undefined, false);
    expect(asked.describeMusicForRequest).toHaveBeenCalledWith("wall", "album");
  });

  it("asks MusicBrainz of a song, by whatever it was asked with, and nothing where it cannot", async () => {
    const asked = { ...sources(), describeSongForRequest: vi.fn(() => Promise.resolve(null)) };
    const song = { title: "Jóga", artist: "Björk", album: null, releaseId: null };

    await catalogueForRequest(asked, { kind: "song", named: song });

    expect(asked.describeSongForRequest).toHaveBeenCalledWith({ kind: "song", named: song });
    expect(asked.describeMusicForRequest).not.toHaveBeenCalled();
    expect(await catalogueForRequest(sources(), { kind: "song", named: song })).toBeNull();
  });

  it("works out anime cours the way the request asks", async () => {
    const asked = sources();

    await catalogueForRequest(asked, {
      kind: "series",
      tmdbId: 7,
      courOrder: "anilist",
      asAnime: true,
    });

    expect(asked.describeForRequest).toHaveBeenCalledWith(7, "series", "anilist", true);
  });

  it("asks nothing where the id its kind is found by is missing", async () => {
    const asked = sources();

    expect(await catalogueForRequest(asked, { kind: "film", musicBrainzId: "wall" })).toBeNull();
    expect(await catalogueForRequest(asked, { kind: "artist", tmdbId: 1 })).toBeNull();
    expect(await catalogueForRequest(asked, { kind: "book", tmdbId: 1 })).toBeNull();
    expect(asked.describeForRequest).not.toHaveBeenCalled();
    expect(asked.describeMusicForRequest).not.toHaveBeenCalled();
    expect(asked.describeBookForRequest).not.toHaveBeenCalled();
  });

  it("asks Open Library of a book, by its Open Library id", async () => {
    const asked = sources();

    await catalogueForRequest(asked, { kind: "book", openLibraryId: 21_277_329 });

    expect(asked.describeBookForRequest).toHaveBeenCalledWith(21_277_329);
    expect(asked.describeForRequest).not.toHaveBeenCalled();
  });

  it("asks Audible of a book asked for by its Audible id", async () => {
    const asked = sources();
    const describeAudiobookForRequest = vi.fn(() => Promise.resolve(null));

    await catalogueForRequest(
      { ...asked, describeAudiobookForRequest },
      { kind: "book", asin: "B08G9PRS1K" },
    );

    expect(describeAudiobookForRequest).toHaveBeenCalledWith("B08G9PRS1K");
    expect(asked.describeBookForRequest).not.toHaveBeenCalled();
  });

  it("asks Open Library of a book it knows, even where it has an Audible id too", async () => {
    const asked = sources();
    const describeAudiobookForRequest = vi.fn(() => Promise.resolve(null));

    await catalogueForRequest(
      { ...asked, describeAudiobookForRequest },
      { kind: "book", openLibraryId: 21_277_329, asin: "B08G9PRS1K" },
    );

    expect(asked.describeBookForRequest).toHaveBeenCalledWith(21_277_329);
    expect(describeAudiobookForRequest).not.toHaveBeenCalled();
  });

  it("asks Audible of a book series, by its Audible id", async () => {
    const describeBookSeriesForRequest = vi.fn(() => Promise.resolve(null));

    await catalogueForRequest(
      { ...sources(), describeBookSeriesForRequest },
      { kind: "bookSeries", seriesAsin: "B006K1RP8I" },
    );
    await catalogueForRequest(sources(), { kind: "bookSeries" });

    expect(describeBookSeriesForRequest).toHaveBeenCalledWith("B006K1RP8I");
  });
});
