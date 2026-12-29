import { takeTurns } from '@ValenceServer/monitor/takeTurns';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import type { Message } from '@ValenceI18n/MessageSchema';
import { join } from 'node:path';
import { PICTURE_FOLDERS } from '@ValenceServer/pictures/PICTURE_FOLDERS';
import { framedNameOf } from '@ValenceServer/pictures/framedNameOf';
import { processedNameOf } from '@ValenceServer/pictures/processedNameOf';

type CacheFileSystem = {
  list: (directory: string) => Promise<string[]>;
  remove: (path: string) => Promise<void>;
};

type CleanupImageCacheOptions = {
  imageCacheDir: string;
  profilesDir: string;
  files: CacheFileSystem;
  nameFor: (url: string) => string;
  listArtworkUrls: () => Promise<(string | null)[]>;
  listKeptPictures: () => Promise<(string | null)[]>;
  musicDir?: string;
  listMusicArtwork?: () => Promise<(string | null)[]>;
  onProblem?: (path: string, reason: Message) => void;
  onProgress?: (phase: SweepPhase, processed: number, total: number) => void;
};

type SweepPhase = 'cache' | 'profiles' | 'music';

/**
 * Takes the filename off a path, since what the database points at is a name and what the sweep
 * walks is a directory of them.
 *
 * @param path - The path.
 * @returns Its last segment.
 */
const baseName = (path: string): string => path.split('/').pop() ?? path;

const NARROWED_OR_TYPED = /(-w\d+|\.type)$/u;

/**
 * Takes off what the cache adds to a picture's name for the narrower copies it keeps and the file
 * saying what type it is, so that every file kept for one picture answers to that picture's name.
 *
 * @param name - A file in the cache.
 * @returns The name of the picture it was kept for.
 */
const pictureNamed = (name: string): string => name.replace(NARROWED_OR_TYPED, '');

/**
 * Removes every file in some directories that nothing in the database points at any more, which is
 * what makes an artwork cache shrink when a library does. Reads what is referenced first and deletes
 * second, so a fetch happening mid-sweep is never deleted out from under itself. The directories are
 * counted through as one, so progress runs once from start to finish.
 *
 * @param folders - Each directory to sweep, with whether a given filename in it is still pointed at.
 * @param files - How to list and remove files.
 * @param phase - Which sweep this is, for reporting progress.
 * @param onProgress - Called as files are worked through.
 * @param onProblem - Called with anything that could not be removed.
 * @returns How many files were removed, and how much disk they held.
 */
const sweep = async (
  folders: readonly { directory: string; isValid: (fileName: string) => boolean }[],
  files: CacheFileSystem,
  phase: SweepPhase,
  onProgress?: CleanupImageCacheOptions['onProgress'],
  onProblem?: CleanupImageCacheOptions['onProblem'],
): Promise<number> => {
  const listed = (
    await Promise.all(
      folders.map(async (folder) =>
        (await files.list(folder.directory)).map((name) => ({ ...folder, name })),
      ),
    )
  ).flat();
  let removed = 0;

  onProgress?.(phase, 0, listed.length);

  for (const [index, { directory, isValid, name }] of listed.entries()) {
    if (!isValid(name)) {
      await files
        .remove(join(directory, name))
        .then(() => {
          removed += 1;
        })
        .catch((error: Error) => {
          onProblem?.(name, verbatimMessage(error.message));
        });
    }

    onProgress?.(phase, index + 1, listed.length);
  }

  return removed;
};

/**
 * Deletes cached artwork and profile photographs that nothing references any more — the posters of
 * removed films, the faces of removed profiles. Artwork is fetched once and kept, so without this a
 * cache only ever grows. A picture still pointed at keeps its narrower copies and its type with it,
 * whether it is a poster, a backdrop, a logo or artwork an administrator chose.
 *
 * The profile directory is swept by what is still wanted there, not by what is a face: the picture
 * behind the way in lives beside the faces, and anything the sweep is not told to keep it removes.
 * A face's original upload and the pictures made from it go together, once nothing points at the face.
 * Album covers and artist pictures are swept the same way, by the albums and artists still there.
 *
 * @param options - Where the cache is, and the database saying what is still referenced.
 * @returns What was removed, counted and measured.
 */
const cleanupImageCache = async ({
  imageCacheDir,
  profilesDir,
  files,
  nameFor,
  listArtworkUrls,
  listKeptPictures,
  musicDir,
  listMusicArtwork,
  onProblem,
  onProgress,
}: CleanupImageCacheOptions): Promise<number> => {
  const validCacheNames = new Set<string>();
  const turn = takeTurns();

  for (const url of await listArtworkUrls()) {
    await turn();

    if (url !== null) {
      validCacheNames.add(nameFor(url));
    }
  }

  const cacheRemoved = await sweep(
    [{ directory: imageCacheDir, isValid: (name) => validCacheNames.has(pictureNamed(name)) }],
    files,
    'cache',
    onProgress,
    onProblem,
  );

  const photoPaths = await listKeptPictures();
  const validPhotoNames = new Set(
    photoPaths.filter((path): path is string => path !== null).map(baseName),
  );

  const validProcessedNames = new Set(
    [...validPhotoNames].flatMap((name) => [processedNameOf(name), framedNameOf(name)]),
  );

  const profilesRemoved = await sweep(
    [
      { directory: profilesDir, isValid: (name) => validPhotoNames.has(name) },
      {
        directory: join(profilesDir, PICTURE_FOLDERS.originals),
        isValid: (name) => validPhotoNames.has(name),
      },
      {
        directory: join(profilesDir, PICTURE_FOLDERS.processed),
        isValid: (name) => validProcessedNames.has(name),
      },
    ],
    files,
    'profiles',
    onProgress,
    onProblem,
  );

  if (musicDir === undefined || listMusicArtwork === undefined) {
    return cacheRemoved + profilesRemoved;
  }

  const artwork = new Set(
    (await listMusicArtwork()).filter((path): path is string => path !== null).map(baseName),
  );

  const musicRemoved = await sweep(
    [{ directory: musicDir, isValid: (name) => artwork.has(name) }],
    files,
    'music',
    onProgress,
    onProblem,
  );

  return cacheRemoved + profilesRemoved + musicRemoved;
};

export type { CacheFileSystem };

export { cleanupImageCache };
