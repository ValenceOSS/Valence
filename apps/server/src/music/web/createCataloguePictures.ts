import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { nameKey } from "@ValenceServer/music/nameKey";
import { findAppleAlbumCoverUrl } from "@ValenceServer/music/web/findAppleAlbumCoverUrl";
import { findReleaseCoversByBarcode } from "@ValenceServer/music/web/findReleaseCoversByBarcode";
import type { ReleaseType } from "@ValenceContracts/schemas/MediaRequest";
import { findAppleArtistPictureUrl } from "@ValenceServer/music/web/findAppleArtistPictureUrl";
import { findDeezerArtistPictureUrl } from "@ValenceServer/music/web/findDeezerArtistPictureUrl";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";

const LISTS_WAITED_FOR_MS = 5000;

const MOST_KEPT = 20_000;

const NOTHING_LASTS_MS = 7 * 24 * 60 * 60 * 1000;

type CataloguePicture = {
  body: ArrayBuffer;
  contentType: string;
  isStandIn?: boolean;
};

type CataloguePicturesOptions = {
  directory: string;
  web: MusicWeb;
  readImage: (url: string) => Promise<CataloguePicture | null>;
  now?: () => number;
  mostKept?: number;
  appleArtistIdOf?: (name: string) => string | null;
};

type NamedRecord = { title: string; artist: string; type?: ReleaseType | null };

type CataloguePictures = {
  cover: (releaseGroupId: string, hint: NamedRecord | null) => Promise<CataloguePicture | null>;
  artistPicture: (name: string, coverOf: string | null) => Promise<CataloguePicture | null>;
  namedCover: (named: NamedRecord) => Promise<CataloguePicture | null>;
  learnNamedCover: (named: NamedRecord, address: string) => Promise<void>;
  whileListRead: <List>(reading: Promise<List>) => Promise<List>;
  findReleaseCovers: (releaseIds: readonly string[]) => Promise<void>;
  releaseCover: (releaseId: string, named: NamedRecord | null) => Promise<CataloguePicture | null>;
  knowsCover: (releaseGroupId: string, hint: NamedRecord | null) => Promise<boolean>;
  knowsArtistPicture: (name: string, coverOf: string | null) => Promise<boolean>;
  knowsNamedCover: (named: NamedRecord) => Promise<boolean>;
  knowsReleaseCover: (releaseId: string, named: NamedRecord | null) => Promise<boolean>;
};

/**
 * The pictures shown while somebody looks for music to ask for — album covers and artists' faces —
 * found once, kept on this server's disk, and served from there to everybody after.
 *
 * Apple's catalogue is asked first for a record, by its name and artist, and the Cover Art Archive
 * only where Apple has nothing or the record is known only by its MusicBrainz id — except a song
 * that names the exact release it is on, whose cover is that release's own on the archive first,
 * which is exact and asks Apple nothing, and Apple's only where the archive has none; an
 * artist's face from their public Apple Music page, or Deezer, or else the cover of their newest
 * record. None of them needs a key. An artist's face is Apple's wherever Apple has one: while Apple
 * is still being asked, Deezer's stands in, marked as standing in so it is not kept for long, and
 * it is forgotten as soon as Apple's is found; where Apple has none, Deezer's is the face. Where each picture came from is remembered beside it, and so is
 * finding nothing, for a week, so a search that turns up the same records again asks nobody.
 * Nothing found because a site was failing is not remembered, so the next search asks again.
 * Asking twice at once for a picture not yet found finds it once, and the second asking brings
 * every lookup the first is waiting on to the front of the pictures, so a picture warmed up ahead
 * and then opened is not held behind everything asked for since. While a list that names records'
 * covers, such as a playlist page, is being read, a cover asked for by name waits for it, five
 * seconds at most, so a cover the list gives is never searched for, and a cover a list gives takes
 * the place of a search that found none. A cover found only by the name a
 * caller gave is kept under that name, never under the record's id, so one caller's wording cannot
 * decide the cover everybody sees; and no more than twenty thousand answers are kept, the oldest
 * making room for the newest.
 *
 * @param options - Where to remember what was found, the way out to the web, the disk cache the
 *   pictures themselves are kept in, the Apple ids of the artists Apple's own lists have named, so
 *   their pages are read without searching for them, and — for a test — how to tell the time.
 * @returns A way to read a cover and an artist's picture, to be told where a record's cover is by
 *   a list that names it, such as a playlist, which is kept unless one is known already, and to find
 *   the covers of many exact releases at once, by their barcodes, in two requests.
 */
const createCataloguePictures = ({
  directory,
  web,
  readImage,
  now = () => Date.now(),
  mostKept = MOST_KEPT,
  appleArtistIdOf = () => null,
}: CataloguePicturesOptions): CataloguePictures => {
  const finding = new Map<string, { answer: Promise<string | null>; hurry: () => void }>();
  const taught = new Map<string, string>();
  const listsBeingRead = new Set<Promise<void>>();
  let kept: number | null = null;

  const namedKey = ({ title, artist, type }: NamedRecord): string =>
    type === undefined || type === null
      ? `named-cover:${artist.toLowerCase()}\n${title.toLowerCase()}`
      : `named-cover:${artist.toLowerCase()}\n${title.toLowerCase()}\n${type}`;

  const fileFor = (key: string): string =>
    join(directory, createHash("sha256").update(key).digest("hex"));

  /**
   * Removes the oldest answers, by the files' own times, so the newest have room.
   *
   * @returns How many answers are kept after it.
   */
  const makeRoom = async (): Promise<number> => {
    const names = await readdir(directory).catch(() => []);
    const aged = await Promise.all(
      names.map(async (name) => ({
        name,
        at: (await stat(join(directory, name)).catch(() => null))?.mtimeMs ?? 0,
      })),
    );
    const oldest = aged
      .toSorted((one, other) => one.at - other.at)
      .slice(0, Math.max(1, Math.ceil(mostKept / 10)));

    await Promise.all(oldest.map(({ name }) => rm(join(directory, name), { force: true })));

    return names.length - oldest.length;
  };

  const remembered = async (key: string): Promise<string | null | undefined> => {
    const file = fileFor(key);
    const said = await readFile(file, "utf8").catch(() => null);

    if (said === null) {
      return undefined;
    }

    if (said !== "") {
      return said;
    }

    const written = await stat(file).catch(() => null);

    return written !== null && now() - written.mtimeMs < NOTHING_LASTS_MS ? null : undefined;
  };

  const whereIs = (key: string, find: () => Promise<string | null>): Promise<string | null> => {
    const already = finding.get(key);

    if (already !== undefined) {
      already.hurry();

      return already.answer;
    }

    const following = { isHurried: false, hurry: (): void => undefined };
    const looking = (async () => {
      const known = await remembered(key);

      if (known !== undefined) {
        return known;
      }

      const { value: found, trouble } = await troubleWatch.during(async () => {
        const followed = web.tracked?.(find) ?? { answer: find(), hurry: () => undefined };

        following.hurry = followed.hurry;

        if (following.isHurried) {
          followed.hurry();
        }

        return followed.answer;
      });

      if (found === null && trouble !== null) {
        return null;
      }

      await mkdir(directory, { recursive: true });
      kept ??= (await readdir(directory).catch(() => [])).length;

      const file = fileFor(key);
      const isNew = (await stat(file).catch(() => null)) === null;

      if (isNew) {
        kept = (kept >= mostKept ? await makeRoom() : kept) + 1;
      }

      await writeFile(file, found ?? "");

      return found;
    })().finally(() => {
      finding.delete(key);
      taught.delete(key);
    });

    finding.set(key, {
      answer: looking,
      hurry: () => {
        following.isHurried = true;
        following.hurry();
      },
    });

    return looking;
  };

  const forget = (key: string): Promise<void> => rm(fileFor(key), { force: true });

  const faceKeysOf = (name: string) => ({
    apple: `apple-face:${nameKey(name)}`,
    deezer: `deezer-face:${nameKey(name)}`,
  });

  /**
   * The face kept for an artist from Apple, or, where none is kept yet, the face kept before faces
   * were kept apart by where they came from, so a server that has already looked its artists up does
   * not ask for every one of them again.
   *
   * @param name - The artist's name.
   * @returns The face's address, nothing where there is none, or not known where it was never asked.
   */
  const rememberedFace = async (name: string): Promise<string | null | undefined> => {
    const kept = await remembered(faceKeysOf(name).apple);

    return kept === undefined ? remembered(`apple-first-face:${nameKey(name)}`) : kept;
  };

  const readable = async (address: string | null): Promise<string | null> =>
    address !== null && (await readImage(address)) !== null ? address : null;

  const listsRead = async (): Promise<void> => {
    if (listsBeingRead.size > 0) {
      await Promise.race([
        Promise.allSettled(listsBeingRead),
        new Promise<void>((done) => {
          setTimeout(done, LISTS_WAITED_FOR_MS).unref();
        }),
      ]);
    }
  };

  const namedCover: CataloguePictures["namedCover"] = async (named) => {
    const key = namedKey(named);
    const address = await whereIs(key, async () => {
      if (named.type === undefined || named.type === null) {
        await listsRead();
      }

      const searched =
        taught.get(key) ??
        (await readable(
          await findAppleAlbumCoverUrl(
            web,
            { title: named.title, artistName: named.artist, type: named.type ?? null },
            appleArtistIdOf(named.artist),
          ),
        ));

      return searched ?? taught.get(key) ?? null;
    });

    return address === null ? null : readImage(address);
  };

  const cover: CataloguePictures["cover"] = async (releaseGroupId, hint) => {
    const named = hint === null ? null : await namedCover(hint);

    if (named !== null) {
      return named;
    }

    const archived = await whereIs(`cover:${releaseGroupId}`, async () =>
      readable(
        `https://coverartarchive.org/release-group/${encodeURIComponent(releaseGroupId)}/front-500`,
      ),
    );

    return archived === null ? null : readImage(archived);
  };

  const knowsNamedCover: CataloguePictures["knowsNamedCover"] = async (named) =>
    (await remembered(namedKey(named))) !== undefined;

  const knowsCover: CataloguePictures["knowsCover"] = async (releaseGroupId, hint) => {
    const named = hint === null ? null : await remembered(namedKey(hint));

    return (
      (named !== undefined && named !== null) ||
      ((hint === null || named !== undefined) &&
        (await remembered(`cover:${releaseGroupId}`)) !== undefined)
    );
  };

  const learnNamedCover: CataloguePictures["learnNamedCover"] = async (named, address) => {
    const key = namedKey(named);

    if (finding.has(key)) {
      taught.set(key, address);

      return;
    }

    if ((await remembered(key)) === null) {
      await writeFile(fileFor(key), address);

      return;
    }

    await whereIs(key, () => Promise.resolve(address));
  };

  const whileListRead: CataloguePictures["whileListRead"] = async (reading) => {
    const settled = reading.then(
      () => undefined,
      () => undefined,
    );

    listsBeingRead.add(settled);

    try {
      return await reading;
    } finally {
      listsBeingRead.delete(settled);
    }
  };

  const findReleaseCovers: CataloguePictures["findReleaseCovers"] = async (releaseIds) => {
    const unknown = (
      await Promise.all(
        releaseIds.map(async (id) =>
          (await remembered(`release-cover:${id}`)) === undefined ? [id] : [],
        ),
      )
    ).flat();

    if (unknown.length === 0) {
      return;
    }

    const covers = await findReleaseCoversByBarcode(web, unknown);

    await Promise.all(
      [...covers].map(async ([id, address]) =>
        whereIs(`release-cover:${id}`, async () => readable(address)),
      ),
    );
  };

  return {
    cover,
    namedCover,
    learnNamedCover,
    whileListRead,
    findReleaseCovers,
    knowsCover,
    knowsNamedCover,
    knowsReleaseCover: async (releaseId, named) => {
      const archived = await remembered(`release-cover:${releaseId}`);

      return (
        (archived !== undefined && archived !== null) ||
        (archived !== undefined &&
          (named === null || (await remembered(namedKey(named))) !== undefined))
      );
    },
    knowsArtistPicture: async (name, coverOf) => {
      const keys = faceKeysOf(name);
      const [apple, deezer] = await Promise.all([rememberedFace(name), remembered(keys.deezer)]);

      return (
        (apple !== undefined && apple !== null) ||
        (deezer !== undefined && deezer !== null) ||
        (apple === null &&
          deezer === null &&
          (coverOf === null || (await knowsCover(coverOf, null))))
      );
    },
    releaseCover: async (releaseId, named) => {
      const address = await whereIs(`release-cover:${releaseId}`, async () =>
        readable(`https://coverartarchive.org/release/${encodeURIComponent(releaseId)}/front-250`),
      );

      if (address !== null) {
        return readImage(address);
      }

      return named === null ? null : namedCover(named);
    },
    artistPicture: async (name, coverOf) => {
      const keys = faceKeysOf(name);
      const known = await rememberedFace(name);

      if (known !== undefined && known !== null) {
        await forget(keys.deezer);

        return readImage(known);
      }

      const asking =
        known === null
          ? null
          : whereIs(keys.apple, async () =>
              readable(await findAppleArtistPictureUrl(web, name, appleArtistIdOf(name))),
            )
              .then(async (found) => {
                if (found !== null) {
                  await forget(keys.deezer);
                }

                return found;
              })
              .catch(() => null);
      const standIn = await whereIs(keys.deezer, async () =>
        readable(await findDeezerArtistPictureUrl(web, name)),
      );
      const arrived = await rememberedFace(name);

      if (arrived !== undefined && arrived !== null) {
        await forget(keys.deezer);

        return readImage(arrived);
      }

      if (standIn !== null) {
        const picture = await readImage(standIn);

        return picture === null ? null : { ...picture, isStandIn: asking !== null };
      }

      const apple = asking === null ? null : await asking;

      if (apple !== null) {
        return readImage(apple);
      }

      return coverOf === null ? null : cover(coverOf, null);
    },
  };
};

export type { CataloguePicture, CataloguePictures, NamedRecord };

export { createCataloguePictures };
