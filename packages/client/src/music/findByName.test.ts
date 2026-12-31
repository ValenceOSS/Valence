import { describe, expect, it, vi } from "vitest";
import { aCatalogueTitle } from "@ValenceClient/testing/aCatalogueTitle";
import { findByName } from "@ValenceClient/music/findByName";
import type { MusicAlbum, MusicArtist } from "@ValenceContracts/schemas/Music";
import type { MediaRequestKind } from "@ValenceContracts/schemas/MediaRequest";

const ID = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;

const anArtist = (name: string, n: number): MusicArtist => ({
  id: ID(n),
  libraryId: ID(99),
  name,
  hasImage: false,
  imageAlbumId: null,
  albumCount: 1,
  trackCount: 1,
  isFavourite: false,
});

const anAlbum = (title: string, artist: string, n: number): MusicAlbum => ({
  id: ID(n),
  libraryId: ID(99),
  title,
  artist: { id: ID(50), name: artist, pictureUrl: null },
  year: null,
  genres: [],
  hasArtwork: false,
  isCompilation: false,
  trackCount: 1,
  durationSeconds: 1,
  sizeBytes: 0,
  isExplicit: false,
  addedAt: "2026-01-01T00:00:00.000Z",
});

const searches = ({
  artists = [],
  albums = [],
  catalogue = [],
}: {
  artists?: MusicArtist[];
  albums?: MusicAlbum[];
  catalogue?: ReturnType<typeof aCatalogueTitle>[];
}) => ({
  library: vi.fn((_query: string) => Promise.resolve({ artists, albums })),
  catalogue: vi.fn((_query: string, _kind: MediaRequestKind) => Promise.resolve(catalogue)),
});

describe("findByName", () => {
  it("opens the library’s own page for an artist it has, however the name was typed", async () => {
    const asked = searches({ artists: [anArtist("alt-J", 1)] });

    await expect(findByName({ kind: "artist", artist: "alt‐J" }, asked)).resolves.toEqual({
      place: { view: { kind: "artist", id: ID(1) } },
      isArtistInstead: false,
    });
    expect(asked.catalogue).not.toHaveBeenCalled();
  });

  it("opens the page for asking for an artist the library lacks, by their exact name", async () => {
    const asked = searches({
      catalogue: [
        aCatalogueTitle({ kind: "artist", id: "dean-martin", title: "Dean Martin" }),
        aCatalogueTitle({ kind: "artist", id: "olivia-dean", title: "Olivia Dean" }),
      ],
    });

    await expect(findByName({ kind: "artist", artist: "Olivia Dean" }, asked)).resolves.toEqual({
      place: { ask: { kind: "artist", id: "olivia-dean" } },
      isArtistInstead: false,
    });
  });

  it("finds the first artist of a joint credit where the whole credit is not found", async () => {
    const asked = searches({});

    asked.catalogue.mockImplementation((query: string) =>
      Promise.resolve(
        query === "Sam Fender"
          ? [aCatalogueTitle({ kind: "artist", id: "sam-fender", title: "Sam Fender" })]
          : [],
      ),
    );

    await expect(
      findByName({ kind: "artist", artist: "Sam Fender & Olivia Dean" }, asked),
    ).resolves.toMatchObject({ place: { ask: { kind: "artist", id: "sam-fender" } } });
  });

  it("opens an album the library has, or else the page for asking for it by its title and artist", async () => {
    const owned = searches({ albums: [anAlbum("The Art of Loving", "Olivia Dean", 2)] });
    const missing = searches({
      catalogue: [
        aCatalogueTitle({
          kind: "album",
          id: "jingo",
          title: "The Art of Loving",
          subtitle: "Jingo",
        }),
        aCatalogueTitle({
          kind: "album",
          id: "art-of-loving",
          title: "The Art of Loving",
          subtitle: "Olivia Dean",
        }),
      ],
    });
    const album = { kind: "album", album: "The Art of Loving", artist: "Olivia Dean" } as const;

    await expect(findByName(album, owned)).resolves.toEqual({
      place: { view: { kind: "album", id: ID(2) } },
      isArtistInstead: false,
    });
    await expect(findByName(album, missing)).resolves.toEqual({
      place: { ask: { kind: "album", id: "art-of-loving" } },
      isArtistInstead: false,
    });
    expect(missing.catalogue).toHaveBeenCalledWith("Olivia Dean The Art of Loving", "album");
  });

  it("never takes another artist whose name only starts the same way a joint credit does", async () => {
    const owned = searches({ albums: [anAlbum("Y", "X Other", 2)] });

    await expect(
      findByName({ kind: "album", album: "Y", artist: "X Somebody" }, owned),
    ).resolves.toBeNull();
  });

  it("opens an album’s artist in its place where the album cannot be found, saying so", async () => {
    const asked = searches({ artists: [anArtist("Olivia Dean", 3)] });

    await expect(
      findByName({ kind: "album", album: "Nowhere", artist: "Olivia Dean" }, asked),
    ).resolves.toEqual({ place: { view: { kind: "artist", id: ID(3) } }, isArtistInstead: true });
  });

  it("finds nothing where neither the library nor the catalogue has it, or neither answers", async () => {
    const asked = searches({});

    asked.library.mockRejectedValue(new Error("down"));
    asked.catalogue.mockRejectedValue(new Error("down"));

    await expect(findByName({ kind: "artist", artist: "Nobody" }, asked)).resolves.toBeNull();
  });
});
