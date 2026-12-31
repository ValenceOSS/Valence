import { describe, expect, it, vi } from "vitest";
import { artistPictureUrl } from "@ValenceServer/requests/musicBrainz/artistPictureUrl";
import { buildSuggestedMixes } from "@ValenceServer/music/mixes/buildSuggestedMixes";
import type { SongSources } from "@ValenceServer/music/mixes/buildSuggestedMixes";
import type { CatalogueSong } from "@ValenceServer/music/MusicService";
import type { DeezerSong } from "@ValenceServer/music/web/deezer/DeezerSong";

const IDS: Readonly<Record<string, number>> = {
  Muse: 1,
  Björk: 2,
  Radiohead: 3,
  Placebo: 4,
  Blur: 5,
  Oasis: 6,
};

const RELATED: Readonly<Record<string, string[]>> = {
  Muse: ["Radiohead", "Placebo", "Björk", "Blur"],
  Björk: ["Oasis"],
};

const aDeezerSong = (artist: string, title: string): DeezerSong => ({
  title,
  artist,
  album: `${artist} album`,
  coverUrl: `https://example.test/${artist}.jpg`,
});

const songsBy = (artist: string, count: number) =>
  Array.from({ length: count }, (_, at) => aDeezerSong(artist, `${artist} song ${at.toString()}`));

const aSong = (at: number, artist: string, genre: string, year: number): CatalogueSong => ({
  id: `t-${artist}-${at.toString()}`,
  title: `${artist} song ${at.toString()}`,
  albumId: `album-${artist}`,
  hasArtwork: true,
  year,
  genres: [genre],
  artists: [{ id: `artist-${artist}`, name: artist }],
});

const LIBRARY = [
  ...Array.from({ length: 6 }, (_, at) => aSong(at, "Muse", "Alternative Rock", 2003)),
  ...Array.from({ length: 3 }, (_, at) => aSong(at, "Björk", "Electronic", 1997)),
];

const someSources = (change: Partial<SongSources> = {}): SongSources => ({
  findArtist: vi.fn((name: string) => Promise.resolve(IDS[name] ?? null)),
  related: vi.fn((artist: { name: string }) => Promise.resolve(RELATED[artist.name] ?? [])),
  topSongs: vi.fn((artistId: number) => {
    const name = Object.entries(IDS).find(([, id]) => id === artistId)?.[0] ?? "Nobody";

    return Promise.resolve(songsBy(name, 20));
  }),
  albumSongs: vi.fn((artist: string, title: string) =>
    Promise.resolve(songsBy(`${artist} ${title}`, 5)),
  ),
  newRecords: vi.fn(() =>
    Promise.resolve([
      { artist: "New", title: "One" },
      { artist: "New", title: "Two" },
    ]),
  ),
  genreSongs: vi.fn((genre: number) => Promise.resolve(songsBy(`Genre ${genre.toString()}`, 30))),
  playlistSongs: vi.fn((words: string) =>
    Promise.resolve([...songsBy(words, 28), aDeezerSong("Muse", "Muse song 0")]),
  ),
  ...change,
});

const building = (sources: SongSources) =>
  buildSuggestedMixes({
    songs: LIBRARY,
    lately: [{ trackId: "t-Muse-0", plays: 5, lastPlayedAtMs: 0 }],
    seed: "2026-12-04",
    sources,
  });

describe("buildSuggestedMixes", () => {
  it("makes every kind of mix it has songs enough for", async () => {
    const mixes = await building(someSources());

    expect(mixes.map((mix) => mix.id)).toEqual([
      "new-to-you",
      "deep-cuts",
      "new-releases",
      "radio-1",
      "radio-2",
      "discovery-1",
      "discovery-2",
      "throwback-2000",
      "throwback-1990",
      "mood-chill",
      "mood-workout",
      "mood-focus",
    ]);
  });

  it("plays what the library holds and suggests the rest, each in its place", async () => {
    const mixes = await building(someSources());
    const chill = mixes.find((mix) => mix.id === "mood-chill");

    expect(chill?.trackIds).toEqual(["t-Muse-0"]);
    expect(chill?.suggested).toHaveLength(28);
    expect(chill?.coverAlbumIds).toEqual(["album-Muse"]);
    expect(chill?.coverUrls).toEqual(["https://example.test/chill vibes.jpg"]);
    expect(chill?.suggested?.every((song) => song.before >= 0 && song.before <= 1)).toBe(true);
  });

  it("suggests only artists new to the library in the mix of them", async () => {
    const mixes = await building(someSources());
    const fresh = mixes.find((mix) => mix.id === "new-to-you");

    expect(fresh?.trackIds).toEqual([]);
    expect(new Set(fresh?.suggested?.map((song) => song.artist))).toEqual(
      new Set(["Radiohead", "Placebo", "Blur", "Oasis"]),
    );
  });

  it("names a radio after the artist most played, with the faces of those like them", async () => {
    const mixes = await building(someSources());
    const radio = mixes.find((mix) => mix.id === "radio-1");

    expect(radio).toMatchObject({
      kind: "radio",
      title: "Muse Radio",
      detail: "With Radiohead, Placebo, Björk and more",
    });
    expect(radio?.faces).toEqual(
      ["Muse", "Radiohead", "Placebo"].map((name) => ({
        id: `name:${name}`,
        name,
        albumId: null,
        pictureUrl: artistPictureUrl(name),
      })),
    );
    expect(radio?.trackIds.length).toBeGreaterThan(0);
  });

  it("discovers the genres played most, leaving out songs the library holds", async () => {
    const mixes = await building(someSources());

    expect(mixes.find((mix) => mix.id === "discovery-1")?.title).toBe("Alternative Rock Discovery");
    expect(mixes.find((mix) => mix.id === "throwback-2000")?.title).toBe("2000s Throwback");
  });

  it("leaves out a mix whose songs could not be found, or are too few", async () => {
    const mixes = await building(
      someSources({
        newRecords: vi.fn(() => Promise.reject(new Error("down"))),
        playlistSongs: vi.fn(() => Promise.resolve(songsBy("Few", 3))),
      }),
    );
    const ids = mixes.map((mix) => mix.id);

    expect(ids).not.toContain("new-releases");
    expect(ids.some((id) => id.startsWith("mood-") || id.startsWith("throwback-"))).toBe(false);
    expect(ids).toContain("deep-cuts");
  });

  it("makes nothing for an empty library", async () => {
    await expect(
      buildSuggestedMixes({ songs: [], lately: [], seed: "x", sources: someSources() }),
    ).resolves.toEqual(expect.not.arrayContaining([expect.objectContaining({ kind: "radio" })]));
  });
});
