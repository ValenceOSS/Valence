import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fileAlbum } from './fileAlbum';
import type { AudioTags } from './AudioTags';

let root = '';

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'valence-album-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const NO_TAGS: AudioTags = {
  artist: null,
  album: null,
  year: null,
  disc: null,
  track: null,
  title: null,
};

const REQUEST = {
  kind: 'artist' as const,
  libraryPath: '',
  title: 'Pink Floyd',
  artistName: 'Pink Floyd',
};

/**
 * Writes files into a download's folder, returning where it is.
 */
const aDownload = async (names: readonly string[]): Promise<string> => {
  const folder = join(root, 'downloads', 'Pink Floyd - The Wall (2011 Remaster) [FLAC]');

  for (const name of names) {
    await mkdir(join(folder, name, '..'), { recursive: true });
    await writeFile(join(folder, name), name);
  }

  return folder;
};

/**
 * Every file under a folder, relative to it, sorted.
 */
const filesUnder = async (folder: string): Promise<string[]> =>
  (await readdir(folder, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1))
    .toSorted();

describe('fileAlbum', () => {
  it('files an album by its tags into its artist’s folder, by disc and track', async () => {
    const download = await aDownload(['CD1/01.flac', 'CD2/03.flac', 'cover.jpg', 'rip.log']);
    const tags: Record<string, AudioTags> = {
      '01.flac': {
        artist: 'Pink Floyd',
        album: 'The Wall',
        year: 1979,
        disc: 1,
        track: 1,
        title: 'In the Flesh?',
      },
      '03.flac': {
        artist: 'Pink Floyd',
        album: 'The Wall',
        year: 1979,
        disc: 2,
        track: 3,
        title: 'Comfortably Numb',
      },
    };
    const library = join(root, 'Music');

    const outcome = await fileAlbum(
      { ...REQUEST, libraryPath: library },
      [{ id: 'wall', title: 'The Wall', airDate: '1979-11-30', filePath: null }],
      download,
      true,
      (path) => Promise.resolve(tags[path.slice(path.lastIndexOf('/') + 1)] ?? NO_TAGS),
    );

    expect(outcome).toEqual({
      filed: new Map([['wall', join(library, 'Pink Floyd', 'The Wall (1979)')]]),
      missing: [],
      trackCounts: new Map([['wall', 2]]),
    });
    expect(await filesUnder(library)).toEqual([
      'Pink Floyd/The Wall (1979)/1-01 - In the Flesh.flac',
      'Pink Floyd/The Wall (1979)/2-03 - Comfortably Numb.flac',
      'Pink Floyd/The Wall (1979)/cover.jpg',
    ]);
    expect(await filesUnder(download)).toHaveLength(4);
  });

  it('names untagged tracks from their files, and the album from the request', async () => {
    const download = await aDownload(['02 - Mother.mp3', '01 - Hey You.mp3']);
    const library = join(root, 'Music');

    await fileAlbum(
      { ...REQUEST, libraryPath: library },
      [{ id: 'wall', title: 'The Wall', airDate: '1979-11-30', filePath: null }],
      download,
      false,
      () => Promise.resolve(NO_TAGS),
    );

    expect(await filesUnder(library)).toEqual([
      'Pink Floyd/The Wall (1979)/01 - Hey You.mp3',
      'Pink Floyd/The Wall (1979)/02 - Mother.mp3',
    ]);
  });

  it('files only the tracks of each album asked for, and says which it could not find', async () => {
    const download = await aDownload(['a.flac', 'b.flac']);
    const library = join(root, 'Music');
    const album = (title: string): AudioTags => ({
      ...NO_TAGS,
      artist: 'Pink Floyd',
      album: title,
    });

    const outcome = await fileAlbum(
      { ...REQUEST, libraryPath: library },
      [
        { id: 'wall', title: 'The Wall', airDate: null, filePath: null },
        { id: 'animals', title: 'Animals', airDate: null, filePath: null },
      ],
      download,
      true,
      (path) => Promise.resolve(album(path.endsWith('a.flac') ? 'The Wall' : 'Meddle')),
    );

    expect(outcome.missing).toEqual(['animals']);
    expect(await filesUnder(library)).toEqual(['Pink Floyd/The Wall/01 - a.flac']);
  });

  it('removes the tracks of the album it replaces that it did not bring', async () => {
    const library = join(root, 'Music');
    const before = join(library, 'Pink Floyd', 'The Wall (1979)');

    await mkdir(before, { recursive: true });
    await writeFile(join(before, '01 - In the Flesh.mp3'), 'old');
    await writeFile(join(before, 'notes.txt'), 'kept');

    const download = await aDownload(['01.flac']);

    await fileAlbum(
      { ...REQUEST, libraryPath: library },
      [{ id: 'wall', title: 'The Wall', airDate: '1979-11-30', filePath: before }],
      download,
      true,
      () =>
        Promise.resolve({
          ...NO_TAGS,
          album: 'The Wall',
          track: 1,
          title: 'In the Flesh?',
          year: 1979,
        }),
    );

    expect(await filesUnder(before)).toEqual(['01 - In the Flesh.flac', 'notes.txt']);
  });

  it('files a collaboration under the artist asked for, and a lossless copy beside the library’s own', async () => {
    const download = await aDownload(['01.flac']);
    const tags: Record<string, AudioTags> = {
      '01.flac': {
        artist: 'An Artist & Another',
        album: 'Together',
        year: 2020,
        disc: 1,
        track: 1,
        title: 'Opening',
      },
    };
    const library = join(root, 'Music');

    const outcome = await fileAlbum(
      { kind: 'artist', libraryPath: library, title: 'An Artist', artistName: 'An Artist' },
      [{ id: 'together', title: 'Together', airDate: null, filePath: null, heldQuality: 'mp3' }],
      download,
      true,
      (path) => Promise.resolve(tags[path.slice(path.lastIndexOf('/') + 1)] ?? NO_TAGS),
    );

    expect(outcome.filed.get('together')).toBe(
      join(library, 'An Artist', 'Together (2020) [Lossless]'),
    );
    expect(outcome.trackCounts.get('together')).toBe(1);
  });

  describe('a song asked for on its own', () => {
    const SONG = {
      kind: 'song' as const,
      libraryPath: '',
      title: 'Comfortably Numb',
      artistName: 'Pink Floyd',
      song: {
        recordingId: '1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51',
        albumMusicBrainzId: '8f2b9b4e-2c1a-4a4d-9f0e-1b2c3d4e5f60',
        album: 'The Wall',
        place: 19,
      },
    };
    const ITEM = {
      id: 'numb',
      title: 'Comfortably Numb',
      airDate: '1979-11-30',
      filePath: null,
    };
    const TAGGED: Record<string, AudioTags> = {
      '01.flac': {
        ...NO_TAGS,
        artist: 'Pink Floyd',
        album: 'The Wall',
        year: 1979,
        track: 1,
        title: 'In the Flesh?',
      },
      '06.flac': {
        ...NO_TAGS,
        artist: 'Pink Floyd',
        album: 'The Wall',
        year: 1979,
        track: 6,
        title: 'Comfortably Numb',
      },
    };

    it('files only the song out of its whole album, as its own file', async () => {
      const download = await aDownload(['01.flac', '06.flac', 'cover.jpg']);
      const library = join(root, 'Music');
      const song = join(library, 'Pink Floyd', 'The Wall (1979)', '06 - Comfortably Numb.flac');

      const outcome = await fileAlbum(
        { ...SONG, libraryPath: library },
        [ITEM],
        download,
        false,
        (path) => Promise.resolve(TAGGED[path.slice(path.lastIndexOf('/') + 1)] ?? NO_TAGS),
      );

      expect(outcome).toEqual({
        filed: new Map([['numb', song]]),
        missing: [],
        trackCounts: new Map([['numb', 1]]),
      });
      expect(await filesUnder(library)).toEqual([
        'Pink Floyd/The Wall (1979)/06 - Comfortably Numb.flac',
        'Pink Floyd/The Wall (1979)/cover.jpg',
      ]);
    });

    it('takes a lone untagged file for the song, and leaves what the folder holds', async () => {
      const download = await aDownload(['Comfortably Numb.mp3']);
      const library = join(root, 'Music');
      const folder = join(library, 'Pink Floyd', 'The Wall (1979)');

      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, '01 - In the Flesh.flac'), 'kept');
      await writeFile(join(folder, 'cover.png'), 'kept');

      await fileAlbum({ ...SONG, libraryPath: library }, [ITEM], download, true, () =>
        Promise.resolve(NO_TAGS),
      );

      expect(await filesUnder(folder)).toEqual([
        '01 - In the Flesh.flac',
        '19 - Comfortably Numb.mp3',
        'cover.png',
      ]);
    });

    it('says the song is missing where the download does not hold it', async () => {
      const download = await aDownload(['01.flac', '02.flac']);

      const outcome = await fileAlbum(
        { ...SONG, libraryPath: join(root, 'Music') },
        [ITEM],
        download,
        true,
        (path) =>
          Promise.resolve(
            path.endsWith('01.flac')
              ? (TAGGED['01.flac'] ?? NO_TAGS)
              : { ...NO_TAGS, title: 'Hey You' },
          ),
      );

      expect(outcome.missing).toEqual(['numb']);
    });
  });
});
