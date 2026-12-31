import { createHash } from "node:crypto";
import { mkdtemp, readdir, stat, utimes, writeFile } from "node:fs/promises";
import { nameKey } from "@ValenceServer/music/nameKey";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { createCataloguePictures } from "@ValenceServer/music/web/createCataloguePictures";
import { findAppleAlbumCoverUrl } from "@ValenceServer/music/web/findAppleAlbumCoverUrl";
import { findReleaseCoversByBarcode } from "@ValenceServer/music/web/findReleaseCoversByBarcode";
import { findAppleArtistPictureUrl } from "@ValenceServer/music/web/findAppleArtistPictureUrl";
import { findDeezerArtistPictureUrl } from "@ValenceServer/music/web/findDeezerArtistPictureUrl";
import type { CataloguePicture } from "@ValenceServer/music/web/createCataloguePictures";

vi.mock("@ValenceServer/music/web/findAppleAlbumCoverUrl", () => ({
  findAppleAlbumCoverUrl: vi.fn(),
}));
vi.mock("@ValenceServer/music/web/findReleaseCoversByBarcode", () => ({
  findReleaseCoversByBarcode: vi.fn(),
}));
vi.mock("@ValenceServer/music/web/findAppleArtistPictureUrl", () => ({
  findAppleArtistPictureUrl: vi.fn(),
}));
vi.mock("@ValenceServer/music/web/findDeezerArtistPictureUrl", () => ({
  findDeezerArtistPictureUrl: vi.fn(),
}));

const ARCHIVED = "https://coverartarchive.org/release-group/rg-1/front-500";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * A picture standing for whatever was read from an address.
 *
 * @param address - Where it was read from.
 * @returns The picture.
 */
const pictureOf = (address: string): CataloguePicture => ({
  body: new TextEncoder().encode(address).buffer,
  contentType: "image/jpeg",
});

/**
 * The pictures, kept in a fresh folder, able to read only the addresses given.
 *
 * @param readable - The addresses that have a picture.
 * @param now - The time it is.
 * @returns The pictures, and what they read and where they keep what they found.
 */
const pictures = async (readable: readonly string[], now = () => 1_000_000_000_000) => {
  const directory = await mkdtemp(join(tmpdir(), "valence-catalogue-"));
  const readImage = vi.fn((url: string) =>
    Promise.resolve(readable.includes(url) ? pictureOf(url) : null),
  );

  return {
    directory,
    readImage,
    found: createCataloguePictures({ directory, web: aWebThatAnswers({}), readImage, now }),
  };
};

const said = (picture: CataloguePicture | null): string | null =>
  picture === null ? null : new TextDecoder().decode(picture.body);

beforeEach(() => {
  vi.mocked(findAppleAlbumCoverUrl).mockReset().mockResolvedValue("https://apple/cover.jpg");
  vi.mocked(findDeezerArtistPictureUrl).mockReset().mockResolvedValue(null);
  vi.mocked(findAppleArtistPictureUrl).mockReset().mockResolvedValue(null);
});

describe("createCataloguePictures", () => {
  it("reads a cover from the Cover Art Archive where Apple’s catalogue has none", async () => {
    vi.mocked(findAppleAlbumCoverUrl).mockResolvedValue(null);
    const { found } = await pictures([ARCHIVED]);

    expect(said(await found.cover("rg-1", { title: "Intimacy", artist: "Bloc Party" }))).toBe(
      ARCHIVED,
    );
  });

  it("keeps a single’s cover apart from the album it shares a name with", async () => {
    vi.mocked(findAppleAlbumCoverUrl).mockImplementation((_web, album) =>
      Promise.resolve(
        album.type === "single" ? "https://apple/single.jpg" : "https://apple/album.jpg",
      ),
    );
    const { found } = await pictures(["https://apple/single.jpg", "https://apple/album.jpg"]);

    expect(
      said(await found.cover("rg-1", { title: "Helicopter", artist: "Bloc Party", type: "album" })),
    ).toBe("https://apple/album.jpg");
    expect(
      said(
        await found.cover("rg-2", { title: "Helicopter", artist: "Bloc Party", type: "single" }),
      ),
    ).toBe("https://apple/single.jpg");
  });

  it("learns a record’s cover from a list that names it, so nobody is asked, but keeps one known", async () => {
    vi.mocked(findAppleAlbumCoverUrl).mockClear().mockResolvedValue("https://apple/found.jpg");
    const { found } = await pictures(["https://apple/listed.jpg", "https://apple/found.jpg"]);

    await found.learnNamedCover({ title: "Isles", artist: "Bicep" }, "https://apple/listed.jpg");

    expect(said(await found.namedCover({ title: "Isles", artist: "Bicep" }))).toBe(
      "https://apple/listed.jpg",
    );
    expect(findAppleAlbumCoverUrl).not.toHaveBeenCalled();

    await found.namedCover({ title: "Intimacy", artist: "Bloc Party" });
    await found.learnNamedCover(
      { title: "Intimacy", artist: "Bloc Party" },
      "https://apple/listed.jpg",
    );

    expect(said(await found.namedCover({ title: "Intimacy", artist: "Bloc Party" }))).toBe(
      "https://apple/found.jpg",
    );
  });

  it("reads a cover from Apple’s catalogue first, before the archive", async () => {
    const { found, readImage } = await pictures(["https://apple/cover.jpg", ARCHIVED]);

    expect(said(await found.cover("rg-1", { title: "Intimacy", artist: "Bloc Party" }))).toBe(
      "https://apple/cover.jpg",
    );
    expect(findAppleAlbumCoverUrl).toHaveBeenCalledWith(
      expect.anything(),
      {
        title: "Intimacy",
        artistName: "Bloc Party",
        type: null,
      },
      null,
    );
    expect(readImage).not.toHaveBeenCalledWith(ARCHIVED);
  });

  it("finds no cover where neither has one and there is nothing to search Apple with", async () => {
    const { found } = await pictures([]);

    expect(await found.cover("rg-1", null)).toBeNull();
    expect(findAppleAlbumCoverUrl).not.toHaveBeenCalled();
  });

  it("hurries what a picture already being found waits on when somebody else asks for it", async () => {
    const hurry = vi.fn();
    const directory = await mkdtemp(join(tmpdir(), "valence-catalogue-"));
    const web = {
      ...aWebThatAnswers({}),
      tracked: <Answer>(work: () => Promise<Answer>) => ({ answer: work(), hurry }),
    };
    const found = createCataloguePictures({
      directory,
      web,
      readImage: async (url) => Promise.resolve(pictureOf(url)),
    });
    const named = { title: "GNX", artist: "Kendrick Lamar" };

    await Promise.all([found.namedCover(named), found.namedCover(named)]);

    expect(hurry).toHaveBeenCalled();
  });

  it("takes a cover a list gives in place of a search that found none", async () => {
    vi.mocked(findAppleAlbumCoverUrl).mockResolvedValue(null);
    const { found } = await pictures(["https://list/cover.jpg"]);
    const named = { title: "Isles", artist: "Bicep" };

    expect(await found.namedCover(named)).toBeNull();

    await found.learnNamedCover(named, "https://list/cover.jpg");

    expect(said(await found.namedCover(named))).toBe("https://list/cover.jpg");
  });

  it("does not keep a cover asked for by its type waiting on a list, which gives covers without one", async () => {
    const { found } = await pictures(["https://apple/cover.jpg"]);
    let finish = (): void => undefined;
    const reading = found.whileListRead(
      new Promise<void>((done) => {
        finish = done;
      }),
    );

    expect(said(await found.namedCover({ title: "Isles", artist: "Bicep", type: "album" }))).toBe(
      "https://apple/cover.jpg",
    );

    finish();
    await reading;
  });

  it("waits for a list being read before searching for a cover it may give, and takes the list’s", async () => {
    const { found } = await pictures(["https://list/cover.jpg"]);
    const named = { title: "3 2 1", artist: "CHRYSTAL & Rudimental" };
    let finish = (): void => undefined;
    const reading = found.whileListRead(
      new Promise<void>((done) => {
        finish = done;
      }).then(async () => found.learnNamedCover(named, "https://list/cover.jpg")),
    );

    const asked = found.namedCover(named);

    await Promise.resolve();
    finish();
    await reading;

    expect(said(await asked)).toBe("https://list/cover.jpg");
    expect(findAppleAlbumCoverUrl).not.toHaveBeenCalled();
  });

  it("keeps the covers found for many releases at once, so each is drawn without asking again", async () => {
    vi.mocked(findReleaseCoversByBarcode).mockResolvedValue(
      new Map([["rel-9", "https://apple/batch.jpg"]]),
    );
    const { found, readImage } = await pictures(["https://apple/batch.jpg"]);

    await found.findReleaseCovers(["rel-9"]);
    readImage.mockClear();

    expect(said(await found.releaseCover("rel-9", { title: "Isles", artist: "Bicep" }))).toBe(
      "https://apple/batch.jpg",
    );
    expect(readImage).not.toHaveBeenCalledWith(
      "https://coverartarchive.org/release/rel-9/front-250",
    );

    await found.findReleaseCovers(["rel-9"]);

    expect(findReleaseCoversByBarcode).toHaveBeenCalledTimes(1);
  });

  it("reads an exact release’s own cover from the archive first, asking Apple only where it has none", async () => {
    vi.mocked(findAppleAlbumCoverUrl).mockClear();
    const release = "https://coverartarchive.org/release/rel-1/front-250";
    const { found } = await pictures([release, "https://apple/cover.jpg"]);

    expect(said(await found.releaseCover("rel-1", { title: "Isles", artist: "Bicep" }))).toBe(
      release,
    );
    expect(findAppleAlbumCoverUrl).not.toHaveBeenCalled();
    expect(said(await found.releaseCover("rel-2", { title: "Isles", artist: "Bicep" }))).toBe(
      "https://apple/cover.jpg",
    );
    expect(await found.releaseCover("rel-3", null)).toBeNull();
  });

  it("reads the cover of a record known only by its name from Apple’s catalogue", async () => {
    const { found } = await pictures(["https://apple/cover.jpg"]);

    expect(said(await found.namedCover({ title: "Isles", artist: "Bicep" }))).toBe(
      "https://apple/cover.jpg",
    );
    expect(findAppleAlbumCoverUrl).toHaveBeenCalledWith(
      expect.anything(),
      {
        title: "Isles",
        artistName: "Bicep",
        type: null,
      },
      null,
    );
  });

  it("remembers where a cover was found, so it is not looked for again", async () => {
    const { found, readImage } = await pictures(["https://apple/cover.jpg"]);
    const hint = { title: "Intimacy", artist: "Bloc Party" };

    await found.cover("rg-1", hint);
    await found.cover("rg-1", hint);

    expect(findAppleAlbumCoverUrl).toHaveBeenCalledTimes(1);
    expect(readImage).toHaveBeenLastCalledWith("https://apple/cover.jpg");
  });

  it("looks for a cover once when it is asked for twice at once", async () => {
    const { found, directory } = await pictures([ARCHIVED]);

    await Promise.all([found.cover("rg-1", null), found.cover("rg-1", null)]);

    expect(await readdir(directory)).toHaveLength(1);
  });

  it("remembers finding nothing for a week, then looks again", async () => {
    let now = Date.now();
    const { found } = await pictures([], () => now);
    const hint = { title: "Intimacy", artist: "Bloc Party" };

    await found.cover("rg-1", hint);
    await found.cover("rg-1", hint);

    expect(findAppleAlbumCoverUrl).toHaveBeenCalledTimes(1);

    now += 2 * WEEK_MS;
    await found.cover("rg-1", hint);

    expect(findAppleAlbumCoverUrl).toHaveBeenCalledTimes(2);
  });

  it("does not remember finding nothing while a site was failing, so it looks again", async () => {
    const { found, readImage } = await pictures([]);
    const hint = { title: "A record", artist: "An artist" };

    vi.mocked(findAppleAlbumCoverUrl).mockResolvedValue(null);
    readImage.mockImplementation(() => {
      troubleWatch.report({ source: "Cover Art Archive", reason: "unreachable" });

      return Promise.resolve(null);
    });

    await found.cover("rg-1", hint);
    await found.cover("rg-1", hint);

    expect(
      readImage.mock.calls.filter(([address]) => address.includes("coverartarchive.org")),
    ).toHaveLength(2);
  });

  it("shows Deezer’s face while Apple Music is still being asked, and Apple’s once it is found", async () => {
    let tellApple: (address: string | null) => void = () => undefined;

    vi.mocked(findAppleArtistPictureUrl).mockReturnValue(
      new Promise((resolve) => {
        tellApple = resolve;
      }),
    );
    vi.mocked(findDeezerArtistPictureUrl).mockResolvedValue("https://deezer/face.jpg");
    const { found } = await pictures(["https://apple/face.jpg", "https://deezer/face.jpg"]);

    const standingIn = await found.artistPicture("Bloc Party", null);

    expect(said(standingIn)).toBe("https://deezer/face.jpg");
    expect(standingIn?.isStandIn).toBe(true);

    tellApple("https://apple/face.jpg");
    await vi.waitFor(async () => {
      expect(said(await found.artistPicture("Bloc Party", null))).toBe("https://apple/face.jpg");
    });

    const settled = await found.artistPicture("Bloc Party", null);

    expect(settled?.isStandIn).toBeUndefined();
    expect(findDeezerArtistPictureUrl).toHaveBeenCalledTimes(1);
    expect(await found.knowsArtistPicture("Bloc Party", null)).toBe(true);
  });

  it("keeps Deezer’s face as the face where Apple Music has none", async () => {
    vi.mocked(findDeezerArtistPictureUrl).mockResolvedValue("https://deezer/face.jpg");
    const { found } = await pictures(["https://deezer/face.jpg"]);

    await found.artistPicture("Bloc Party", null);

    const kept = await found.artistPicture("Bloc Party", null);

    expect(said(kept)).toBe("https://deezer/face.jpg");
    expect(kept?.isStandIn).toBe(false);
    expect(findAppleArtistPictureUrl).toHaveBeenCalledTimes(1);
  });

  it("uses a face kept before faces were kept apart by where they came from, asking nobody", async () => {
    const { found, directory } = await pictures(["https://apple/old-face.jpg"]);

    await writeFile(
      join(
        directory,
        createHash("sha256")
          .update(`apple-first-face:${nameKey("Bloc Party")}`)
          .digest("hex"),
      ),
      "https://apple/old-face.jpg",
    );

    expect(said(await found.artistPicture("Bloc Party", null))).toBe("https://apple/old-face.jpg");
    expect(findAppleArtistPictureUrl).not.toHaveBeenCalled();
    expect(findDeezerArtistPictureUrl).not.toHaveBeenCalled();
  });

  it("shows the cover of a record of theirs where no face is found", async () => {
    const { found } = await pictures([ARCHIVED]);

    expect(said(await found.artistPicture("Bloc Party", "rg-1"))).toBe(ARCHIVED);
    expect(await found.artistPicture("Bloc Party", null)).toBeNull();
  });

  it("knows an artist by their name however it is written", async () => {
    vi.mocked(findDeezerArtistPictureUrl).mockResolvedValue("https://deezer/face.jpg");
    const { found } = await pictures(["https://deezer/face.jpg"]);

    await found.artistPicture("Bloc Party", null);
    await found.artistPicture("bloc party", null);

    expect(findDeezerArtistPictureUrl).toHaveBeenCalledTimes(1);
  });

  it("forgets an old memory of nothing by the file’s own time", async () => {
    const { found, directory } = await pictures([], () => Date.now());

    await found.cover("rg-2", null);

    const [file] = await readdir(directory);
    const longAgo = new Date(Date.now() - 2 * WEEK_MS);

    await utimes(join(directory, file ?? ""), longAgo, longAgo);
    vi.mocked(findAppleAlbumCoverUrl).mockClear();
    await found.cover("rg-2", { title: "A", artist: "B" });

    expect(findAppleAlbumCoverUrl).toHaveBeenCalledTimes(1);
  });

  it("keeps a cover found by a caller’s wording apart from the record’s own id", async () => {
    const { found } = await pictures(["https://apple/cover.jpg"]);

    vi.mocked(findAppleAlbumCoverUrl).mockResolvedValueOnce("https://apple/wrong.jpg");
    await found.cover("rg-1", { title: "Wrong", artist: "Wrong" });
    await found.cover("rg-1", { title: "Intimacy", artist: "Bloc Party" });

    expect(findAppleAlbumCoverUrl).toHaveBeenCalledTimes(2);
    expect(findAppleAlbumCoverUrl).toHaveBeenLastCalledWith(
      expect.anything(),
      {
        title: "Intimacy",
        artistName: "Bloc Party",
        type: null,
      },
      null,
    );
  });

  it("keeps no more answers than it was given room for", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-catalogue-"));
    const found = createCataloguePictures({
      directory,
      web: aWebThatAnswers({}),
      readImage: () => Promise.resolve(null),
      mostKept: 2,
    });

    for (const id of ["a", "b", "c", "d"]) {
      await found.cover(id, null);
    }

    expect(await readdir(directory)).toHaveLength(2);
  });

  it("makes room for a new answer by removing the oldest ones", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-catalogue-"));
    const found = createCataloguePictures({
      directory,
      web: aWebThatAnswers({}),
      readImage: () => Promise.resolve(null),
      mostKept: 10,
    });

    for (const id of ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]) {
      await found.cover(id, null);
    }

    const before = await readdir(directory);

    for (const [index, name] of before.entries()) {
      const at = new Date(Date.now() - (100 - index) * 1000);

      await utimes(join(directory, name), at, at);
    }

    await found.cover("k", null);

    const after = await readdir(directory);

    expect(after).toHaveLength(10);
    expect(after).not.toContain(before[0]);
    expect(after).toContain(before[1]);
  });

  it("does not count an expired answer written again as a new one", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-catalogue-"));
    const found = createCataloguePictures({
      directory,
      web: aWebThatAnswers({}),
      readImage: () => Promise.resolve(null),
      now: () => Date.now(),
      mostKept: 2,
    });

    await found.cover("a", null);
    await found.cover("b", null);

    const names = await readdir(directory);
    const longAgo = new Date(Date.now() - 2 * WEEK_MS);

    for (const name of names) {
      await utimes(join(directory, name), longAgo, longAgo);
    }

    await found.cover("a", null);

    const mtimes = await Promise.all(
      names.map(async (name) => (await stat(join(directory, name))).mtimeMs),
    );

    expect(await readdir(directory)).toHaveLength(2);
    expect(mtimes.filter((at) => at > longAgo.getTime() + WEEK_MS)).toHaveLength(1);
  });

  it("knows whether it already holds an answer, so a caller can tell a cached lookup from a new one", async () => {
    const { found } = await pictures([ARCHIVED]);

    expect(await found.knowsCover("rg-1", null)).toBe(false);

    await found.cover("rg-1", null);

    expect(await found.knowsCover("rg-1", null)).toBe(true);
    expect(await found.knowsCover("rg-9", null)).toBe(false);

    await found.cover("rg-2", null);

    expect(await found.knowsCover("rg-2", { title: "A", artist: "B" })).toBe(false);

    await found.cover("rg-2", { title: "A", artist: "B" });

    expect(await found.knowsCover("rg-2", { title: "A", artist: "B" })).toBe(true);
  });
});
