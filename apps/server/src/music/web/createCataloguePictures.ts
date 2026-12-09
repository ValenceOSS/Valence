import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { nameKey } from '@ValenceServer/music/nameKey';
import { findAppleAlbumCoverUrl } from './findAppleAlbumCoverUrl';
import { findAppleArtistPictureUrl } from './findAppleArtistPictureUrl';
import { findDeezerArtistPictureUrl } from './findDeezerArtistPictureUrl';
import type { MusicWeb } from './createMusicWeb';
import { troubleWatch } from '@ValenceServer/sources/troubleWatch';

const MOST_KEPT = 20_000;

const NOTHING_LASTS_MS = 7 * 24 * 60 * 60 * 1000;

type CataloguePicture = {
  body: ArrayBuffer;
  contentType: string;
};

type CataloguePicturesOptions = {
  directory: string;
  web: MusicWeb;
  readImage: (url: string) => Promise<CataloguePicture | null>;
  now?: () => number;
  mostKept?: number;
};

type CataloguePictures = {
  cover: (
    releaseGroupId: string,
    hint: { title: string; artist: string } | null,
  ) => Promise<CataloguePicture | null>;
  artistPicture: (name: string, coverOf: string | null) => Promise<CataloguePicture | null>;
  namedCover: (named: { title: string; artist: string }) => Promise<CataloguePicture | null>;
  releaseCover: (
    releaseId: string,
    named: { title: string; artist: string } | null,
  ) => Promise<CataloguePicture | null>;
  knowsCover: (
    releaseGroupId: string,
    hint: { title: string; artist: string } | null,
  ) => Promise<boolean>;
  knowsArtistPicture: (name: string, coverOf: string | null) => Promise<boolean>;
  knowsNamedCover: (named: { title: string; artist: string }) => Promise<boolean>;
  knowsReleaseCover: (
    releaseId: string,
    named: { title: string; artist: string } | null,
  ) => Promise<boolean>;
};

/**
 * The pictures shown while somebody looks for music to ask for — album covers and artists' faces —
 * found once, kept on this server's disk, and served from there to everybody after.
 *
 * Apple's catalogue is asked first for everything, by the record's name and artist, and the Cover
 * Art Archive only where Apple has nothing or the record is known only by its MusicBrainz id; an
 * artist's face from their public Apple Music page, or Deezer, or else the cover of their newest
 * record. None of them needs a key. Where each picture came from is remembered beside it, and so is
 * finding nothing, for a week, so a search that turns up the same records again asks nobody.
 * Nothing found because a site was failing is not remembered, so the next search asks again.
 * Asking twice at once for a picture not yet found finds it once. A cover found only by the name a
 * caller gave is kept under that name, never under the record's id, so one caller's wording cannot
 * decide the cover everybody sees; and no more than twenty thousand answers are kept, the oldest
 * making room for the newest.
 *
 * @param options - Where to remember what was found, the way out to the web, the disk cache the
 *   pictures themselves are kept in, and — for a test — how to tell the time.
 * @returns A way to read a cover and an artist's picture.
 */
const createCataloguePictures = ({
  directory,
  web,
  readImage,
  now = () => Date.now(),
  mostKept = MOST_KEPT,
}: CataloguePicturesOptions): CataloguePictures => {
  const finding = new Map<string, Promise<string | null>>();
  let kept: number | null = null;

  const namedKey = ({ title, artist }: { title: string; artist: string }): string =>
    `named-cover:${artist.toLowerCase()}\n${title.toLowerCase()}`;

  const fileFor = (key: string): string =>
    join(directory, createHash('sha256').update(key).digest('hex'));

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
    const said = await readFile(file, 'utf8').catch(() => null);

    if (said === null) {
      return undefined;
    }

    if (said !== '') {
      return said;
    }

    const written = await stat(file).catch(() => null);

    return written !== null && now() - written.mtimeMs < NOTHING_LASTS_MS ? null : undefined;
  };

  const whereIs = (key: string, find: () => Promise<string | null>): Promise<string | null> => {
    const already = finding.get(key);

    if (already !== undefined) {
      return already;
    }

    const looking = (async () => {
      const known = await remembered(key);

      if (known !== undefined) {
        return known;
      }

      const { value: found, trouble } = await troubleWatch.during(find);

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

      await writeFile(file, found ?? '');

      return found;
    })().finally(() => {
      finding.delete(key);
    });

    finding.set(key, looking);

    return looking;
  };

  const readable = async (address: string | null): Promise<string | null> =>
    address !== null && (await readImage(address)) !== null ? address : null;

  const namedCover: CataloguePictures['namedCover'] = async ({ title, artist }) => {
    const address = await whereIs(namedKey({ title, artist }), async () =>
      readable(await findAppleAlbumCoverUrl(web, { title, artistName: artist })),
    );

    return address === null ? null : readImage(address);
  };

  const cover: CataloguePictures['cover'] = async (releaseGroupId, hint) => {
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

  const knowsNamedCover: CataloguePictures['knowsNamedCover'] = async (named) =>
    (await remembered(namedKey(named))) !== undefined;

  const knowsCover: CataloguePictures['knowsCover'] = async (releaseGroupId, hint) => {
    const named = hint === null ? null : await remembered(namedKey(hint));

    return (
      (named !== undefined && named !== null) ||
      ((hint === null || named !== undefined) &&
        (await remembered(`cover:${releaseGroupId}`)) !== undefined)
    );
  };

  return {
    cover,
    namedCover,
    knowsCover,
    knowsNamedCover,
    knowsReleaseCover: async (releaseId, named) => {
      const fromApple = named === null ? null : await remembered(namedKey(named));

      return (
        (fromApple !== undefined && fromApple !== null) ||
        ((named === null || fromApple !== undefined) &&
          (await remembered(`release-cover:${releaseId}`)) !== undefined)
      );
    },
    knowsArtistPicture: async (name, coverOf) => {
      const face = await remembered(`apple-first-face:${nameKey(name)}`);

      return (
        face !== undefined &&
        (face !== null || coverOf === null || (await knowsCover(coverOf, null)))
      );
    },
    releaseCover: async (releaseId, named) => {
      const fromApple = named === null ? null : await namedCover(named);

      if (fromApple !== null) {
        return fromApple;
      }

      const address = await whereIs(`release-cover:${releaseId}`, async () =>
        readable(`https://coverartarchive.org/release/${encodeURIComponent(releaseId)}/front-250`),
      );

      return address === null ? null : readImage(address);
    },
    artistPicture: async (name, coverOf) => {
      const address = await whereIs(
        `apple-first-face:${nameKey(name)}`,
        async () =>
          (await readable(await findAppleArtistPictureUrl(web, name))) ??
          readable(await findDeezerArtistPictureUrl(web, name)),
      );

      if (address !== null) {
        return readImage(address);
      }

      return coverOf === null ? null : cover(coverOf, null);
    },
  };
};

export type { CataloguePicture, CataloguePictures };

export { createCataloguePictures };
