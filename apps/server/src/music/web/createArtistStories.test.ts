import { beforeEach, describe, expect, it, vi } from "vitest";
import { RequestCatalogueSchema } from "@ValenceContracts/schemas/MediaRequest";
import { describeArtistForRequest } from "@ValenceServer/requests/musicBrainz/describeArtistForRequest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { createArtistStories } from "@ValenceServer/music/web/createArtistStories";
import { findArtistBio } from "@ValenceServer/music/web/findArtistBio";
import { findArtistOnMusicBrainz } from "@ValenceServer/music/web/findArtistOnMusicBrainz";

vi.mock("@ValenceServer/music/web/findArtistOnMusicBrainz", () => ({
  findArtistOnMusicBrainz: vi.fn(),
}));
vi.mock("@ValenceServer/music/web/findArtistBio", () => ({ findArtistBio: vi.fn() }));
vi.mock("@ValenceServer/requests/musicBrainz/describeArtistForRequest", () => ({
  describeArtistForRequest: vi.fn(),
}));

const ALBUM_ONE = "00000000-0000-4000-8000-000000000001";

const ALBUM_TWO = "00000000-0000-4000-8000-000000000002";

const SINGLE = "00000000-0000-4000-8000-000000000003";

const EP = "00000000-0000-4000-8000-000000000004";

const DESCRIBED = RequestCatalogueSchema.parse({
  title: "Bloc Party",
  year: null,
  albums: [
    { id: ALBUM_ONE, title: "Silent Alarm", type: "album", firstReleased: "2005-02-14" },
    { id: ALBUM_TWO, title: "Intimacy", type: "album", firstReleased: "2008-08-21" },
    { id: SINGLE, title: "Helicopter", type: "single", firstReleased: "2004-11-01" },
    { id: EP, title: "The Nextwave Sessions", type: "ep", firstReleased: null },
  ],
});

beforeEach(() => {
  vi.mocked(findArtistOnMusicBrainz).mockReset().mockResolvedValue("mb-bloc-party");
  vi.mocked(describeArtistForRequest).mockReset().mockResolvedValue(DESCRIBED);
  vi.mocked(findArtistBio)
    .mockReset()
    .mockResolvedValue({ bio: "An English rock band.", sourceUrl: "https://en.wikipedia.org/x" });
});

describe("createArtistStories", () => {
  it("tells about an artist and lists the albums and EPs the library does not have, newest first", async () => {
    const stories = createArtistStories(aWebThatAnswers({}));

    expect(await stories.about({ name: "Bloc Party" }, ["Silent Alarm (Deluxe)"])).toEqual({
      bio: "An English rock band.",
      sourceUrl: "https://en.wikipedia.org/x",
      missing: [
        {
          releaseGroupId: ALBUM_TWO,
          title: "Intimacy",
          type: "album",
          year: 2008,
          coverUrl: `/api/music/catalogue/covers/${ALBUM_TWO}?title=Intimacy&artist=Bloc+Party&type=album`,
        },
        {
          releaseGroupId: EP,
          title: "The Nextwave Sessions",
          type: "ep",
          year: null,
          coverUrl: `/api/music/catalogue/covers/${EP}?title=The+Nextwave+Sessions&artist=Bloc+Party&type=ep`,
        },
      ],
    });
  });

  it("asks after an artist the library already knows on MusicBrainz by that, without a search", async () => {
    await createArtistStories(aWebThatAnswers({})).about(
      { name: "Bloc Party", musicBrainzId: "mb-known" },
      [],
    );

    expect(findArtistOnMusicBrainz).not.toHaveBeenCalled();
    expect(describeArtistForRequest).toHaveBeenCalledWith(expect.anything(), "mb-known", 2);
  });

  it("finds the artist and reads their records the way it is given, as the page showing them does", async () => {
    const findArtist = vi.fn(() => Promise.resolve("mb-shared"));
    const readAlbums = vi.fn(() => Promise.resolve(DESCRIBED.albums));

    const told = await createArtistStories(aWebThatAnswers({}), { findArtist, readAlbums }).about(
      { name: "Bloc Party" },
      [],
    );

    expect(findArtist).toHaveBeenCalledWith("Bloc Party");
    expect(readAlbums).toHaveBeenCalledWith("mb-shared");
    expect(findArtistBio).toHaveBeenCalledWith(expect.anything(), "mb-shared");
    expect(findArtistOnMusicBrainz).not.toHaveBeenCalled();
    expect(describeArtistForRequest).not.toHaveBeenCalled();
    expect(told.missing.map((album) => album.title)).toContain("Intimacy");
  });

  it("reads the sentences about an artist the way it is given, where they are kept apart", async () => {
    const readBio = vi.fn(() => Promise.resolve({ bio: "Kept.", sourceUrl: null }));

    const told = await createArtistStories(aWebThatAnswers({}), { readBio }).about(
      { name: "Bloc Party", musicBrainzId: "mb-known" },
      [],
    );

    expect(readBio).toHaveBeenCalledWith("mb-known");
    expect(findArtistBio).not.toHaveBeenCalled();
    expect(told.bio).toBe("Kept.");
  });

  it("keeps what it found about an artist known on MusicBrainz apart from another of the same name", async () => {
    const stories = createArtistStories(aWebThatAnswers({}));

    await stories.about({ name: "Bloc Party" }, []);
    await stories.about({ name: "Bloc Party", musicBrainzId: "mb-known" }, []);

    expect(describeArtistForRequest).toHaveBeenCalledWith(expect.anything(), "mb-known", 2);
  });

  it("says nothing where the artist is not found on MusicBrainz", async () => {
    vi.mocked(findArtistOnMusicBrainz).mockResolvedValue(null);

    expect(await createArtistStories(aWebThatAnswers({})).about({ name: "Nobody" }, [])).toEqual({
      bio: null,
      sourceUrl: null,
      missing: [],
    });
    expect(describeArtistForRequest).not.toHaveBeenCalled();
  });

  it("asks about the same artist only once while what it found is fresh", async () => {
    const stories = createArtistStories(aWebThatAnswers({}));

    await Promise.all([
      stories.about({ name: "Bloc Party" }, []),
      stories.about({ name: "bloc party" }, []),
    ]);
    await stories.about({ name: "Bloc Party" }, ["Intimacy"]);

    expect(findArtistOnMusicBrainz).toHaveBeenCalledTimes(1);
  });

  it("says whether it already knows about an artist, whatever the case of their name", async () => {
    const stories = createArtistStories(aWebThatAnswers({}));

    expect(stories.knows({ name: "Bloc Party" })).toBe(false);
    await stories.about({ name: "Bloc Party" }, []);
    expect(stories.knows({ name: "bloc party" })).toBe(true);
    expect(findArtistOnMusicBrainz).toHaveBeenCalledTimes(1);
  });

  it("asks again after a question that failed", async () => {
    vi.mocked(findArtistOnMusicBrainz).mockRejectedValueOnce(new Error("offline"));
    const stories = createArtistStories(aWebThatAnswers({}));

    await expect(stories.about({ name: "Bloc Party" }, [])).rejects.toThrow("offline");
    await stories.about({ name: "Bloc Party" }, []);

    expect(findArtistOnMusicBrainz).toHaveBeenCalledTimes(2);
  });
});
