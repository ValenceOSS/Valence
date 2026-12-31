import { describe, expect, it, vi } from "vitest";
import { describeCatalogueTitle } from "@ValenceServer/requests/catalogue/describeCatalogueTitle";
import type { DescriptionSources } from "@ValenceServer/requests/catalogue/describeCatalogueTitle";

const PINK_FLOYD = "83d91898-7763-47d7-b03b-b92132375c47";

const ALBUM = {
  id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  title: "The Wall",
  type: "album" as const,
  firstReleased: "1979-11-30",
};

/**
 * Sources that know Severance and Pink Floyd, and find Deezer's 2 as Pink Floyd.
 */
const sources = () => {
  const given = {
    describeTitle: vi.fn<DescriptionSources["describeTitle"]>(() =>
      Promise.resolve({
        title: "Severance",
        year: 2022,
        overview: null,
        posterUrl: null,
        backdropUrl: "https://b.jpg",
        genres: ["Drama"],
        runtimeMinutes: 55,
        cast: [{ personId: 1, name: "Adam Scott", role: "Mark S.", photoUrl: null }],
        trailerKey: "abc123",
        rating: 8.4,
        certifications: { GB: "15", DE: "16" },
      }),
    ),
    describeMusic: vi.fn<DescriptionSources["describeMusic"]>(() =>
      Promise.resolve({
        title: "Pink Floyd",
        year: null,
        aliases: [],
        overview: "UK rock band",
        posterUrl: null,
        runtimeMinutes: null,
        releaseDates: { theatrical: null, digital: null, physical: null },
        episodes: [],
        isEnded: true,
        artist: "Pink Floyd",
        albums: [ALBUM],
      }),
    ),
    describeAppleAlbum: vi.fn<DescriptionSources["describeAppleAlbum"]>(() =>
      Promise.resolve({
        notes: "A rock opera about isolation.",
      }),
    ),
    describeDeezerAlbum: vi.fn<DescriptionSources["describeDeezerAlbum"]>(() =>
      Promise.resolve({
        genres: ["Rock"],
        label: "Columbia Records",
        tracks: [
          {
            disc: 1,
            number: 1,
            title: "In the Flesh?",
            seconds: 199,
            previewUrl: "/api/music/catalogue/deezer-previews/1",
          },
        ],
      }),
    ),
    findAppleOnMusicBrainz: vi.fn(() => Promise.resolve(null)),
    findOnMusicBrainz: vi.fn<DescriptionSources["findOnMusicBrainz"]>((_kind, deezerId) =>
      Promise.resolve(deezerId === 2 ? PINK_FLOYD : null),
    ),
    describeBook: vi.fn<DescriptionSources["describeBook"]>((openLibraryId) =>
      Promise.resolve(
        openLibraryId === 21_277_329
          ? {
              title: "Project Hail Mary",
              year: 2021,
              overview: "A lone astronaut wakes up.",
              posterUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
              authors: ["Andy Weir"],
              subjects: ["Science fiction"],
            }
          : null,
      ),
    ),
  };

  return given satisfies DescriptionSources;
};

describe("describeCatalogueTitle", () => {
  it("describes a series with its backdrop, genres and cast", async () => {
    const asked = sources();

    expect(await describeCatalogueTitle(asked, "series", "95396")).toMatchObject({
      kind: "series",
      id: "95396",
      musicBrainzId: null,
      backdropUrl: "https://b.jpg",
      cast: [{ name: "Adam Scott" }],
    });
    expect(asked.describeTitle).toHaveBeenCalledWith("95396", "tv");
  });

  it("gives a film or series its rating and the age certificate of the region asked for", async () => {
    expect(await describeCatalogueTitle(sources(), "series", "95396")).toMatchObject({
      rating: 8.4,
      certification: "15",
      certificationRegion: "GB",
    });
    expect(await describeCatalogueTitle(sources(), "series", "95396", "DE")).toMatchObject({
      certification: "16",
      certificationRegion: "DE",
    });
    expect(await describeCatalogueTitle(sources(), "series", "95396", "FR")).toMatchObject({
      certification: null,
    });
  });

  it("gives a film or series its title logo, where the catalogue has one", async () => {
    const withLogo = {
      ...sources(),
      readLogo: vi.fn((tmdbId: string) =>
        Promise.resolve(tmdbId === "95396" ? "https://logo.png" : null),
      ),
    };

    expect(await describeCatalogueTitle(withLogo, "series", "95396")).toMatchObject({
      logoUrl: "https://logo.png",
    });
    expect(await describeCatalogueTitle(withLogo, "film", "1")).toMatchObject({ logoUrl: null });
    expect(await describeCatalogueTitle(sources(), "series", "95396")).toMatchObject({
      logoUrl: null,
    });
  });

  it("describes an artist from the charts by the MusicBrainz id they turn out to have, each record with its cover", async () => {
    const asked = sources();

    expect(await describeCatalogueTitle(asked, "artist", "deezer-2")).toMatchObject({
      kind: "artist",
      id: PINK_FLOYD,
      musicBrainzId: PINK_FLOYD,
      overview: "UK rock band",
      albums: [
        {
          ...ALBUM,
          coverUrl: `/api/music/catalogue/covers/${ALBUM.id}?title=The+Wall&artist=Pink+Floyd&type=album`,
        },
      ],
    });
    expect(asked.describeMusic).toHaveBeenCalledWith(PINK_FLOYD, "artist");
  });

  it("fills an album in with its songs, genre and label from Deezer, and its notes from Apple Music", async () => {
    const asked = sources();

    expect(await describeCatalogueTitle(asked, "album", ALBUM.id)).toMatchObject({
      kind: "album",
      overview: "A rock opera about isolation.",
      genres: ["Rock"],
      label: "Columbia Records",
      tracks: [
        {
          disc: 1,
          number: 1,
          title: "In the Flesh?",
          seconds: 199,
          previewUrl: "/api/music/catalogue/deezer-previews/1",
        },
      ],
      isStillReading: false,
    });
    expect(asked.describeDeezerAlbum).toHaveBeenCalledWith({
      title: "Pink Floyd",
      artistName: "Pink Floyd",
      releaseGroupId: ALBUM.id,
    });
    expect(asked.describeAppleAlbum).toHaveBeenCalledWith({
      title: "Pink Floyd",
      artistName: "Pink Floyd",
      releaseGroupId: ALBUM.id,
      type: "album",
    });
  });

  it("answers without Deezer’s or Apple’s details while they are still being read, and says so", async () => {
    const asked = sources();

    asked.describeDeezerAlbum.mockResolvedValue(undefined);

    expect(await describeCatalogueTitle(asked, "album", ALBUM.id)).toMatchObject({
      overview: "A rock opera about isolation.",
      isStillReading: true,
    });

    asked.describeDeezerAlbum.mockResolvedValue(null);
    asked.describeAppleAlbum.mockResolvedValue(undefined);

    expect(await describeCatalogueTitle(asked, "album", ALBUM.id)).toMatchObject({
      overview: "UK rock band",
      isStillReading: true,
    });
  });

  it("keeps what MusicBrainz says of an album neither Deezer nor Apple Music has", async () => {
    const asked = sources();

    asked.describeAppleAlbum.mockResolvedValue(null);
    asked.describeDeezerAlbum.mockResolvedValue(null);

    expect(await describeCatalogueTitle(asked, "album", ALBUM.id)).toMatchObject({
      overview: "UK rock band",
      genres: [],
      label: null,
      tracks: [],
    });
  });

  it("plays a preview found by name of each song on an album Deezer does not have", async () => {
    const asked = sources();

    asked.describeAppleAlbum.mockResolvedValue(null);
    asked.describeDeezerAlbum.mockResolvedValue(null);
    asked.describeMusic.mockResolvedValue({
      title: "The Wall",
      year: 1979,
      aliases: [],
      overview: null,
      posterUrl: null,
      runtimeMinutes: null,
      releaseDates: { theatrical: null, digital: null, physical: null },
      episodes: [],
      isEnded: true,
      artist: "Pink Floyd",
      albums: [{ ...ALBUM, tracks: [{ title: "Hey You", seconds: 280 }] }],
    });

    expect((await describeCatalogueTitle(asked, "album", ALBUM.id))?.tracks).toEqual([
      {
        disc: 1,
        number: 1,
        title: "Hey You",
        seconds: 280,
        previewUrl:
          "/api/music/catalogue/named-previews?title=Hey+You&artist=Pink+Floyd&album=The+Wall",
      },
    ]);
  });

  it("adds what else MusicBrainz knows of an album: when it came out, its label and genres", async () => {
    const facts = {
      releasedOn: "1997-05-21",
      type: "Album",
      label: "Parlophone",
      catalogueNumber: "NODATA 02",
      formats: ["CD"],
      editions: 12,
      genres: ["alternative rock"],
    };
    const asked = { ...sources(), readAlbumFacts: vi.fn(() => Promise.resolve(facts)) };

    asked.describeDeezerAlbum.mockResolvedValue(null);

    expect(await describeCatalogueTitle(asked, "album", ALBUM.id)).toMatchObject({
      genres: ["alternative rock"],
      label: "Parlophone",
      albumFacts: facts,
    });
  });

  it("asks for what else MusicBrainz knows of an album while the album itself is still being read", async () => {
    const asked = sources();
    const described = asked.describeMusic.getMockImplementation();
    let isFactsAsked = false;

    asked.describeMusic.mockImplementation(async (...args) => {
      await new Promise((resolve) => setTimeout(resolve, 0));

      return isFactsAsked ? (described?.(...args) ?? null) : null;
    });

    expect(
      await describeCatalogueTitle(
        {
          ...asked,
          readAlbumFacts: () => {
            isFactsAsked = true;

            return Promise.resolve(null);
          },
        },
        "album",
        ALBUM.id,
      ),
    ).not.toBeNull();
  });

  it("takes the label from MusicBrainz ahead of Deezer", async () => {
    const asked = {
      ...sources(),
      readAlbumFacts: vi.fn(() =>
        Promise.resolve({
          releasedOn: "1997-05-21",
          type: "Album",
          label: "Parlophone",
          catalogueNumber: null,
          formats: [],
          editions: 1,
          genres: [],
        }),
      ),
    };

    expect(await describeCatalogueTitle(asked, "album", ALBUM.id)).toMatchObject({
      label: "Parlophone",
    });
  });

  it("asks Apple Music nothing about an artist", async () => {
    const asked = sources();

    await describeCatalogueTitle(asked, "artist", "deezer-2");

    expect(asked.describeAppleAlbum).not.toHaveBeenCalled();
  });

  it("knows nothing of music MusicBrainz cannot find", async () => {
    const asked = sources();

    expect(await describeCatalogueTitle(asked, "album", "deezer-9")).toBeNull();
    expect(await describeCatalogueTitle(asked, "album", "deezer-nonsense")).toBeNull();
    expect(asked.describeMusic).not.toHaveBeenCalled();
  });

  it("describes a book with its authors, subjects and cover, by its Open Library number", async () => {
    const asked = sources();

    expect(await describeCatalogueTitle(asked, "book", "21277329")).toMatchObject({
      kind: "book",
      id: "21277329",
      title: "Project Hail Mary",
      subtitle: "Andy Weir",
      year: 2021,
      overview: "A lone astronaut wakes up.",
      genres: ["Science fiction"],
      authors: ["Andy Weir"],
      musicBrainzId: null,
      backdropUrl: null,
    });
    expect(asked.describeBook).toHaveBeenCalledWith(21_277_329);
  });

  it("describes a book from Audible or Hardcover as the Open Library work it is, so it can be asked for", async () => {
    const asked = {
      ...sources(),
      resolveBook: vi.fn((id: string) => Promise.resolve(id === "asin:B1" ? 21_277_329 : null)),
    };

    expect(await describeCatalogueTitle(asked, "book", "asin:B1")).toMatchObject({
      id: "21277329",
      title: "Project Hail Mary",
    });
    expect(await describeCatalogueTitle(asked, "book", "asin:B9")).toBeNull();
  });

  it("describes a book listed from Audible as Audible sells it, with who reads it", async () => {
    const describeAudiobook = vi.fn(() =>
      Promise.resolve({
        source: "audible" as const,
        id: "B08G9PRS1K",
        asin: "B08G9PRS1K",
        title: "Project Hail Mary",
        subtitle: null,
        authors: ["Andy Weir"],
        narrators: ["Ray Porter"],
        series: null,
        year: 2021,
        runtimeSeconds: 58_200,
        language: "English",
        publisher: null,
        coverUrl: "https://m.media-amazon.com/hail-mary.jpg",
        isAbridged: false,
        overview: "A lone astronaut wakes up.",
        genres: ["Science Fiction"],
      }),
    );
    const resolveBook = vi.fn(() => Promise.resolve(21_277_329));
    const asked = { ...sources(), describeAudiobook, resolveBook };

    expect(await describeCatalogueTitle(asked, "book", "asin:B08G9PRS1K")).toMatchObject({
      kind: "book",
      id: "asin:B08G9PRS1K",
      title: "Project Hail Mary",
      subtitle: "Andy Weir",
      narrators: ["Ray Porter"],
      runtimeMinutes: 970,
      posterUrl: "https://m.media-amazon.com/hail-mary.jpg",
    });
    expect(describeAudiobook).toHaveBeenCalledWith("B08G9PRS1K");
    expect(resolveBook).not.toHaveBeenCalled();
  });

  it("falls back to Open Library for a book Audible does not answer for", async () => {
    const asked = {
      ...sources(),
      describeAudiobook: vi.fn(() => Promise.resolve(null)),
      resolveBook: vi.fn(() => Promise.resolve(21_277_329)),
    };

    expect(await describeCatalogueTitle(asked, "book", "asin:B08G9PRS1K")).toMatchObject({
      id: "21277329",
    });
  });

  it("finds nothing of a book Open Library does not know, or an id that is not a number", async () => {
    const asked = sources();

    expect(await describeCatalogueTitle(asked, "book", "5")).toBeNull();
    expect(await describeCatalogueTitle(asked, "book", "OL5W")).toBeNull();
    expect(await describeCatalogueTitle(asked, "book", "-3")).toBeNull();
    expect(asked.describeBook).toHaveBeenCalledTimes(1);
  });
});
