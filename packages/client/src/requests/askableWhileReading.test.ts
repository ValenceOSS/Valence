import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { askableWhileReading } from "@ValenceClient/requests/askableWhileReading";

const ARTIST_ID = "461b2c68-02ff-4fd4-b5d3-cbdf6211708b";

const RELEASE_ID = "8a103b36-a632-425f-8980-da934b0c1eb3";

const aCache = () => {
  const cache = new QueryClient();

  cache.setQueryData(musicQueries.discography(ARTIST_ID).queryKey, {
    musicBrainzId: "09cd958e-754b-414d-b8da-e2376135dcd0",
    releases: [
      {
        id: RELEASE_ID,
        title: "An Album",
        type: "album",
        year: 2017,
        coverUrl: "/api/music/catalogue/covers/an-album",
        albumId: null,
      },
    ],
  });

  return cache;
};

describe("askableWhileReading", () => {
  it("starts an album’s page from the discography it was chosen from, with its artist", () => {
    const cache = aCache();

    cache.setQueryData(musicQueries.artist(ARTIST_ID).queryKey, {
      artist: {
        id: ARTIST_ID,
        libraryId: "23f52d25-a4bd-4b1f-9d7e-62dd47cdf375",
        name: "A Band",
        hasImage: false,
        imageAlbumId: null,
        albumCount: 1,
        trackCount: 10,
        isFavourite: false,
      },
      albums: [],
      appearsOn: [],
      popular: [],
    });

    expect(askableWhileReading(cache, "album", RELEASE_ID)).toEqual({
      kind: "album",
      id: RELEASE_ID,
      title: "An Album",
      subtitle: "A Band",
      year: 2017,
      posterUrl: "/api/music/catalogue/covers/an-album",
    });
  });

  it("starts it without its artist where their page has not been read", () => {
    expect(askableWhileReading(aCache(), "album", RELEASE_ID)?.subtitle).toBeNull();
  });

  it("starts a title’s page from a search it was found in", () => {
    const cache = new QueryClient();

    cache.setQueryData(requestsQueries.askableSearch("an album", "album").queryKey, [
      {
        kind: "album",
        id: RELEASE_ID,
        title: "An Album",
        subtitle: "A Band",
        year: 2017,
        overview: null,
        posterUrl: null,
        standing: { status: "askable", mediaId: null, requestId: null, requestState: null },
      },
    ]);

    expect(askableWhileReading(cache, "album", RELEASE_ID)?.title).toBe("An Album");
  });

  it("starts an album’s page from a search of music it was found in", () => {
    const cache = new QueryClient();

    cache.setQueryData(requestsQueries.musicCatalogue("an album", "album").queryKey, [
      {
        kind: "album",
        musicBrainzId: RELEASE_ID,
        title: "An Album",
        artist: "A Band",
        disambiguation: null,
        type: "album",
        year: 2017,
        coverUrl: "/api/music/catalogue/covers/an-album",
      },
    ]);

    expect(askableWhileReading(cache, "album", RELEASE_ID)).toMatchObject({
      title: "An Album",
      subtitle: "A Band",
      posterUrl: "/api/music/catalogue/covers/an-album",
    });
  });

  it("knows nothing of a title no list has shown", () => {
    expect(
      askableWhileReading(aCache(), "album", "ffd092bb-fc91-46df-9cdc-6001b3125a0f"),
    ).toBeNull();
    expect(askableWhileReading(aCache(), "artist", RELEASE_ID)).toBeNull();
  });
});
