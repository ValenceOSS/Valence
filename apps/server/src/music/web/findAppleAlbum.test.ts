import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { findAppleAlbum } from "@ValenceServer/music/web/findAppleAlbum";

const ARTIST = {
  "itunes.apple.com/search": { results: [{ artistId: 7, artistName: "Bloc Party" }] },
};

describe("findAppleAlbum", () => {
  it("finds the artist’s own album of that title, the one with a cover first", async () => {
    const web = aWebThatAnswers({
      ...ARTIST,
      "itunes.apple.com/lookup": {
        results: [
          { wrapperType: "artist" },
          { wrapperType: "collection", collectionId: 1, collectionName: "Silent Alarm" },
          {
            wrapperType: "collection",
            collectionId: 2,
            collectionName: "Silent Alarm - EP",
            collectionViewUrl: "https://music.apple.com/album/2?uo=4",
            artworkUrl100: "https://img/a/100x100bb.jpg",
            primaryGenreName: "Alternative",
            copyright: "℗ 2005 Wichita",
          },
        ],
      },
    });

    expect(
      await findAppleAlbum(web, { title: "Silent Alarm (2005)", artistName: "Bloc Party" }),
    ).toEqual({
      id: 2,
      link: "https://music.apple.com/album/2?uo=4",
      artworkUrl: "https://img/a/100x100bb.jpg",
      genre: "Alternative",
      copyright: "℗ 2005 Wichita",
    });
  });

  it("finds nothing where the artist is unknown or has no album of that title", async () => {
    const unknown = aWebThatAnswers({});
    const elsewhere = aWebThatAnswers({
      ...ARTIST,
      "itunes.apple.com/lookup": {
        results: [{ wrapperType: "collection", collectionId: 3, collectionName: "Intimacy" }],
      },
    });

    expect(await findAppleAlbum(unknown, { title: "Intimacy", artistName: "Nobody" })).toBeNull();
    expect(
      await findAppleAlbum(elsewhere, { title: "Silent Alarm", artistName: "Bloc Party" }),
    ).toBeNull();
  });
});

describe("findAppleAlbum by type", () => {
  const BOTH = {
    ...ARTIST,
    "itunes.apple.com/lookup": {
      results: [
        {
          wrapperType: "collection",
          collectionId: 10,
          collectionName: "Helicopter - Single",
          artworkUrl100: "https://img/single/100x100bb.jpg",
        },
        {
          wrapperType: "collection",
          collectionId: 11,
          collectionName: "Helicopter",
          artworkUrl100: "https://img/album/100x100bb.jpg",
        },
      ],
    },
  };

  it("takes the album, not the single named after it, for an album", async () => {
    expect(
      (
        await findAppleAlbum(aWebThatAnswers(BOTH), {
          title: "Helicopter",
          artistName: "Bloc Party",
          type: "album",
        })
      )?.id,
    ).toBe(11);
  });

  it("takes the single, not the album named the same, for a single", async () => {
    expect(
      (
        await findAppleAlbum(aWebThatAnswers(BOTH), {
          title: "Helicopter",
          artistName: "Bloc Party",
          type: "single",
        })
      )?.id,
    ).toBe(10);
  });

  it("finds the album in one search of its title and artist where that lists it", async () => {
    const web = aWebThatAnswers({
      "entity=album&limit=25": {
        results: [
          {
            wrapperType: "collection",
            collectionId: 9,
            collectionName: "Silent Alarm",
            artistName: "Bloc Party",
            artworkUrl100: "https://img/a/100x100bb.jpg",
          },
        ],
      },
    });

    expect(
      await findAppleAlbum(web, { title: "Silent Alarm", artistName: "Bloc Party" }),
    ).toMatchObject({ id: 9 });
    expect(web.json).toHaveBeenCalledTimes(1);
  });

  it("takes an album found by searching only where it is by the same artist, or the one credited first", async () => {
    const web = aWebThatAnswers({
      "entity=album&limit=25": {
        results: [
          {
            wrapperType: "collection",
            collectionId: 3,
            collectionName: "Silent Alarm",
            artistName: "The Bloc Party Tribute Band",
          },
          {
            wrapperType: "collection",
            collectionId: 4,
            collectionName: "Silent Alarm",
            artistName: "Bloc Party",
          },
        ],
      },
    });

    expect(
      await findAppleAlbum(web, { title: "Silent Alarm", artistName: "Bloc Party & Friends" }),
    ).toMatchObject({ id: 4 });
  });

  it("lists the artist’s own albums where searching finds none of theirs", async () => {
    const web = aWebThatAnswers({
      "entity=album&limit=25": {
        results: [
          {
            wrapperType: "collection",
            collectionId: 3,
            collectionName: "Silent Alarm",
            artistName: "Somebody Else",
          },
        ],
      },
      ...ARTIST,
      "itunes.apple.com/lookup": {
        results: [{ wrapperType: "collection", collectionId: 1, collectionName: "Silent Alarm" }],
      },
    });

    expect(
      await findAppleAlbum(web, { title: "Silent Alarm", artistName: "Bloc Party" }),
    ).toMatchObject({ id: 1 });
  });
});
