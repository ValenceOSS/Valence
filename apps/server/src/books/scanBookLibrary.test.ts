import { mkdtemp, mkdir, rm, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zipSync } from 'fflate';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { openAudiobook } from './openAudiobook';
import { bookPathFor, scanBookLibrary } from './scanBookLibrary';
import type {
  ArrivedBook,
  BookRow,
  BookStore,
  ChapterRow,
  ScannedFile,
  StoredChapter,
} from './scanBookLibrary';

vi.mock('./openAudiobook', () => ({ openAudiobook: vi.fn() }));

const aTrack = (durationSeconds: number, track: number | null, title: string | null = null) => ({
  layout: 'audio' as const,
  durationSeconds,
  marks: [],
  track,
  about: { series: 'Dune', title, authors: ['Frank Herbert'], description: null },
  readCover: () => Promise.resolve(null),
});

const A_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);

let where = '';

const books: BookRow[] = [];

const chapters: ChapterRow[] = [];

let held: StoredChapter[] = [];

const removeByPaths = vi.fn<(libraryId: string, paths: string[]) => Promise<number>>();

const markScanned = vi.fn<(libraryId: string) => Promise<void>>();

const regroup = vi.fn<BookStore['regroup']>();

const store = (): BookStore => ({
  listStored: () => Promise.resolve(held),
  upsertBook: (row) => {
    books.push(row);

    return Promise.resolve(`book-${books.length.toString()}`);
  },
  upsertChapter: (_libraryId, row) => {
    chapters.push(row);

    return Promise.resolve();
  },
  removeByPaths,
  regroup,
  markScanned,
});

const listing = (paths: string[]): ScannedFile[] =>
  paths.map((path) => ({ path, sizeBytes: 10, modifiedAtMs: 100 }));

const DESCRIBED =
  '<ComicInfo><Series>Rent-A-Girlfriend</Series><Writer>Reiji Miyajima</Writer><Summary>A student hires a girlfriend.</Summary></ComicInfo>';

const aComic = async (path: string, pages: number, described?: string): Promise<void> => {
  const files: Record<string, Uint8Array> = {};

  for (let at = 1; at <= pages; at += 1) {
    files[`p${String(at).padStart(3, '0')}.png`] = A_PNG;
  }

  if (described !== undefined) {
    files['ComicInfo.xml'] = new TextEncoder().encode(described);
  }

  await writeFile(path, zipSync(files));
};

beforeAll(async () => {
  where = await mkdtemp(join(tmpdir(), 'valence-scan-'));

  await mkdir(join(where, 'Rent-A-Girlfriend (Digital)'), { recursive: true });
  await aComic(join(where, 'Rent-A-Girlfriend (Digital)', 'Rent-A-Girlfriend v01 (2020).cbz'), 3);
  await aComic(join(where, 'Rent-A-Girlfriend (Digital)', 'Rent-A-Girlfriend v02 (2020).cbz'), 4);
  await aComic(join(where, 'Loose Volume.cbz'), 2);
  await aComic(join(where, 'Described Volume.cbz'), 2, DESCRIBED);

  await mkdir(join(where, 'A Series Folder'), { recursive: true });
  await aComic(join(where, 'A Series Folder', 'v01.cbz'), 2, DESCRIBED);

  await mkdir(join(where, 'A Titled Volume'), { recursive: true });
  await aComic(
    join(where, 'A Titled Volume', 'v01.cbz'),
    2,
    '<ComicInfo><Title>The Black Swordsman</Title></ComicInfo>',
  );
});

afterAll(async () => {
  await rm(where, { recursive: true, force: true });
});

beforeEach(() => {
  books.length = 0;
  chapters.length = 0;
  held = [];
  removeByPaths.mockReset().mockResolvedValue(0);
  vi.mocked(openAudiobook).mockReset().mockResolvedValue(aTrack(600, null));
  markScanned.mockReset().mockResolvedValue(undefined);
  regroup.mockReset().mockResolvedValue(undefined);
});

const scan = async (paths: string[], force = false) =>
  scanBookLibrary({
    libraryId: 'a-library',
    root: where,
    files: { listFiles: () => Promise.resolve({ files: listing(paths), unreadable: [] }) },
    store: store(),
    force,
  });

const scanReporting = async (paths: string[], onAdded: (book: ArrivedBook) => void) =>
  scanBookLibrary({
    libraryId: 'a-library',
    root: where,
    files: { listFiles: () => Promise.resolve({ files: listing(paths), unreadable: [] }) },
    store: store(),
    onAdded,
  });

describe('bookPathFor', () => {
  it('makes the folder the book, since a folder is a series', () => {
    expect(bookPathFor('/library', '/library/Some Manga/v01.cbz')).toBe('/library/Some Manga');
  });

  it('makes a loose file its own book, since it has no folder to belong to', () => {
    expect(bookPathFor('/library', '/library/One Shot.cbz')).toBe('/library/One Shot.cbz');
  });

  it('makes a disc folder part of the book in the folder above it', () => {
    expect(bookPathFor('/library', '/library/Author/Title/CD2/01.mp3')).toBe(
      '/library/Author/Title',
    );
  });

  it('keeps a disc folder at the top of the library as a book of its own', () => {
    expect(bookPathFor('/library', '/library/CD1/01.mp3')).toBe('/library/CD1');
  });
});

describe('scanBookLibrary', () => {
  it('says why an audiobook could not be read, in plain words, and counts it as unreadable', async () => {
    const onProblem = vi.fn();

    vi.mocked(openAudiobook).mockRejectedValue(
      Object.assign(new Error('Failed to determine audio format'), {
        name: 'CouldNotDetermineFileTypeError',
      }),
    );

    const result = await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: {
        listFiles: () =>
          Promise.resolve({ files: listing([join(where, 'Odd.m4b')]), unreadable: [] }),
        accessProblemOf: () => Promise.resolve(null),
      },
      store: store(),
      onProblem,
    });

    expect(result.failed).toBe(1);
    expect(onProblem).toHaveBeenCalledWith(
      join(where, 'Odd.m4b'),
      expect.objectContaining({ code: 'server.library.unreadable.unknownKind' }),
    );
  });

  it('says this server may not read an audiobook before blaming what is in it', async () => {
    const onProblem = vi.fn();
    const notAllowed = {
      code: 'server.library.unreadable.fileNotAllowed',
      message: 'No.',
      values: {},
    };

    vi.mocked(openAudiobook).mockRejectedValue(new Error('EACCES: permission denied'));

    await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: {
        listFiles: () =>
          Promise.resolve({ files: listing([join(where, 'Locked.m4b')]), unreadable: [] }),
        accessProblemOf: () => Promise.resolve(notAllowed),
      },
      store: store(),
      onProblem,
    });

    expect(onProblem).toHaveBeenCalledWith(join(where, 'Locked.m4b'), notAllowed);
  });

  it('says why a folder it could not open was left out, rather than leaving it out without a word', async () => {
    const onProblem = vi.fn();
    const notAllowed = {
      code: 'server.library.unreadable.folderNotAllowed',
      message: 'No.',
      values: {},
    };

    await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: {
        listFiles: () => Promise.resolve({ files: [], unreadable: [join(where, 'Locked')] }),
        problemOfUnreadablePath: () => Promise.resolve(notAllowed),
      },
      store: store(),
      onProblem,
    });

    expect(onProblem).toHaveBeenCalledWith(join(where, 'Locked'), notAllowed);
  });

  it('reads a folder as one book with its chapters', async () => {
    const folder = join(where, 'Rent-A-Girlfriend (Digital)');
    const result = await scan([
      join(folder, 'Rent-A-Girlfriend v01 (2020).cbz'),
      join(folder, 'Rent-A-Girlfriend v02 (2020).cbz'),
    ]);

    expect(result.added).toBe(2);
    expect(books).toHaveLength(1);
    expect(books[0]?.title).toBe('Rent-A-Girlfriend');
    expect(chapters.map((chapter) => chapter.number)).toEqual([1, 2]);
  });

  it('counts the pages of each chapter, which is what a reader needs', async () => {
    const folder = join(where, 'Rent-A-Girlfriend (Digital)');

    await scan([
      join(folder, 'Rent-A-Girlfriend v01 (2020).cbz'),
      join(folder, 'Rent-A-Girlfriend v02 (2020).cbz'),
    ]);

    expect(chapters.map((chapter) => chapter.pageCount)).toEqual([3, 4]);
  });

  it('reads manga right to left, which is how it is read', async () => {
    await scan([join(where, 'Loose Volume.cbz')]);

    expect(books[0]?.direction).toBe('rightToLeft');
    expect(books[0]?.layout).toBe('fixed');
  });

  it('leaves alone what has not changed, so a big library costs the difference', async () => {
    const path = join(where, 'Loose Volume.cbz');
    held = [{ path, sizeBytes: 10, modifiedAtMs: 100 }];

    const result = await scan([path]);

    expect(result.added).toBe(0);
    expect(result.updated).toBe(0);
    expect(chapters).toHaveLength(0);
  });

  it('moves the files of a book read as one book per disc into the book they belong to', async () => {
    const book = join(where, 'Frank Herbert', 'Dune');
    const first = join(book, 'CD1', '01.mp3');
    const second = join(book, 'CD2', '01.mp3');
    held = [
      { path: first, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD1') },
      { path: second, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD2') },
    ];

    await scan([first, second]);

    expect(regroup.mock.calls).toEqual([
      ['a-library', { path: first, from: join(book, 'CD1'), to: book }],
      ['a-library', { path: second, from: join(book, 'CD2'), to: book }],
    ]);
    expect(removeByPaths).not.toHaveBeenCalled();
    expect(books.map((one) => one.path)).toEqual([book]);
    expect(chapters.map((chapter) => chapter.number)).toEqual([1001, 2001]);
  });

  it('moves the first disc into the book first, whatever order the files are listed in', async () => {
    const book = join(where, 'Frank Herbert', 'Dune');
    const first = join(book, 'CD1', '01.mp3');
    const second = join(book, 'CD2', '01.mp3');
    const added = join(book, 'CD10', '01.mp3');
    held = [
      { path: first, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD1') },
      { path: second, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD2') },
    ];

    await scan([added, second, first]);

    expect(regroup.mock.calls.map(([, move]) => move.path)).toEqual([first, second]);
    expect(chapters.map((chapter) => chapter.number)).toEqual([1001, 2001, 10_001]);
  });

  it('moves the first disc into the book first, however its discs are named', async () => {
    const book = join(where, 'Frank Herbert', 'Dune');
    const first = join(book, 'Disc 1', '01.mp3');
    const second = join(book, 'CD2', '01.mp3');
    held = [
      { path: first, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'Disc 1') },
      { path: second, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD2') },
    ];

    await scan([second, first]);

    expect(regroup.mock.calls.map(([, move]) => move.path)).toEqual([first, second]);
  });

  it('keeps the first disc’s book when only a later disc is read again', async () => {
    const book = join(where, 'Frank Herbert', 'Dune');
    const first = join(book, 'CD1', '01.mp3');
    const second = join(book, 'CD2', '01.mp3');
    held = [
      { path: first, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD1') },
      { path: second, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD2') },
    ];

    await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      within: join(book, 'CD2'),
      files: { listFiles: () => Promise.resolve({ files: listing([second]), unreadable: [] }) },
      store: store(),
    });

    expect(regroup.mock.calls.map(([, move]) => move)).toEqual([
      { path: first, from: join(book, 'CD1'), to: book },
      { path: second, from: join(book, 'CD2'), to: book },
    ]);
  });

  it('keeps the book of the first disc still there, passing over one whose files have gone', async () => {
    const book = join(where, 'Frank Herbert', 'Dune');
    const first = join(book, 'CD1', '01.mp3');
    const second = join(book, 'CD2', '01.mp3');
    held = [
      {
        path: first,
        sizeBytes: 10,
        modifiedAtMs: 100,
        bookPath: join(book, 'CD1'),
        missingSince: new Date('2026-12-01T00:00:00Z'),
      },
      { path: second, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD2') },
    ];

    await scan([second]);

    expect(regroup.mock.calls.map(([, move]) => move)).toEqual([
      { path: second, from: join(book, 'CD2'), to: book },
    ]);
  });

  it('keeps the first disc’s book when its files have come back, and not once they have just gone', async () => {
    const book = join(where, 'Frank Herbert', 'Dune');
    const first = join(book, 'CD1', '01.mp3');
    const second = join(book, 'CD2', '01.mp3');
    const discs = (missingSince: Date | null) => [
      { path: first, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD1'), missingSince },
      { path: second, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(book, 'CD2') },
    ];

    held = discs(new Date('2026-12-01T00:00:00Z'));
    await scan([first, second]);

    expect(regroup.mock.calls[0]?.[1]).toEqual({ path: first, from: join(book, 'CD1'), to: book });

    regroup.mockClear();
    held = discs(null);
    await scan([second]);

    expect(regroup.mock.calls.map(([, move]) => move)).toEqual([
      { path: second, from: join(book, 'CD2'), to: book },
    ]);
  });

  it('reads a file again that a regroup left marked, as after a scan that stopped partway', async () => {
    const book = join(where, 'Frank Herbert', 'Dune');
    const first = join(book, 'CD1', '01.mp3');
    held = [{ path: first, sizeBytes: 10, modifiedAtMs: 0, bookPath: book }];

    await scan([first]);

    expect(regroup).not.toHaveBeenCalled();
    expect(chapters.map(({ path, number }) => ({ path, number }))).toEqual([
      { path: first, number: 1001 },
    ]);
  });

  it('leaves a file alone that is already in the book it belongs to', async () => {
    const path = join(where, 'Frank Herbert', 'Dune', 'CD1', '01.mp3');
    held = [
      { path, sizeBytes: 10, modifiedAtMs: 100, bookPath: join(where, 'Frank Herbert', 'Dune') },
    ];

    await scan([path]);

    expect(regroup).not.toHaveBeenCalled();
    expect(chapters).toHaveLength(0);
  });

  it('reads a file again when it has been rewritten', async () => {
    const path = join(where, 'Loose Volume.cbz');
    held = [{ path, sizeBytes: 10, modifiedAtMs: 1 }];

    const result = await scan([path]);

    expect(result.updated).toBe(1);
  });

  it('reads everything again when told to, however unchanged it looks', async () => {
    const path = join(where, 'Loose Volume.cbz');
    held = [{ path, sizeBytes: 10, modifiedAtMs: 100 }];

    expect((await scan([path], true)).updated).toBe(1);
  });

  it('forgets a book that is no longer on disk', async () => {
    held = [{ path: join(where, 'Gone.cbz'), sizeBytes: 10, modifiedAtMs: 100 }];
    removeByPaths.mockResolvedValue(1);

    const result = await scan([join(where, 'Loose Volume.cbz')]);

    expect(result.removed).toBe(1);
    expect(removeByPaths).toHaveBeenCalledWith('a-library', [join(where, 'Gone.cbz')]);
  });

  describe('a chapter whose file goes missing', () => {
    const keeping = () => ({
      setAside: vi.fn((_libraryId: string, _paths: string[], _now: Date) => Promise.resolve()),
      markFound: vi.fn((_libraryId: string, _paths: string[]) => Promise.resolve()),
      listMissingSince: vi.fn((_libraryId: string, _before: Date) => Promise.resolve<string[]>([])),
    });
    const here = () => join(where, 'Loose Volume.cbz');
    const scanKeeping = (kept: ReturnType<typeof keeping>, paths: string[], leftOut?: string[]) =>
      scanBookLibrary({
        libraryId: 'a-library',
        root: where,
        files: {
          listFiles: () =>
            Promise.resolve({
              files: listing(paths),
              unreadable: [],
              ...(leftOut === undefined ? {} : { leftOut }),
            }),
        },
        store: { ...store(), ...kept },
      });

    it('is set aside rather than removed, keeping where readers were in it', async () => {
      held = [
        { path: join(where, 'Gone.cbz'), sizeBytes: 10, modifiedAtMs: 100 },
        { path: here(), sizeBytes: 10, modifiedAtMs: 100 },
      ];
      const kept = keeping();

      const result = await scanKeeping(kept, [here()]);

      expect(kept.setAside).toHaveBeenCalledWith(
        'a-library',
        [join(where, 'Gone.cbz')],
        expect.any(Date),
      );
      expect(removeByPaths).not.toHaveBeenCalled();
      expect(result).toMatchObject({ removed: 0, missing: 1 });
    });

    it('is not set aside when only another folder of the library is read again', async () => {
      held = [
        { path: join(where, 'Elsewhere', 'Gone.cbz'), sizeBytes: 10, modifiedAtMs: 100 },
        { path: join(where, 'Here', 'Volume.cbz'), sizeBytes: 10, modifiedAtMs: 100 },
      ];
      const kept = keeping();
      const markScanned = vi.fn((_libraryId: string) => Promise.resolve());
      const listed: string[] = [];

      await scanBookLibrary({
        libraryId: 'a-library',
        root: where,
        within: join(where, 'Here'),
        files: {
          listFiles: (folder) => {
            listed.push(folder);

            return Promise.resolve({ files: listing([]), unreadable: [] });
          },
        },
        store: { ...store(), ...kept, markScanned },
      });

      expect(listed).toStrictEqual([join(where, 'Here')]);
      expect(kept.setAside).toHaveBeenCalledWith(
        'a-library',
        [join(where, 'Here', 'Volume.cbz')],
        expect.any(Date),
      );
      expect(kept.listMissingSince).not.toHaveBeenCalled();
      expect(markScanned).not.toHaveBeenCalled();
    });

    it('is no longer missing once it comes back', async () => {
      held = [
        { path: here(), sizeBytes: 10, modifiedAtMs: 100, missingSince: new Date('2026-10-01') },
      ];
      const kept = keeping();

      const result = await scanKeeping(kept, [here()]);

      expect(kept.markFound).toHaveBeenCalledWith('a-library', [here()]);
      expect(result).toMatchObject({ returned: 1 });
    });

    it('is removed once it has been missing for thirty days', async () => {
      held = [{ path: here(), sizeBytes: 10, modifiedAtMs: 100 }];
      const kept = keeping();

      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-10-31T12:00:00.000Z'));
      kept.listMissingSince.mockResolvedValue([join(where, 'Long Gone.cbz')]);

      try {
        await scanKeeping(kept, [here()]);
      } finally {
        vi.useRealTimers();
      }

      expect(removeByPaths).toHaveBeenCalledWith('a-library', [join(where, 'Long Gone.cbz')]);
      expect(kept.listMissingSince).toHaveBeenCalledWith(
        'a-library',
        new Date('2026-10-01T12:00:00.000Z'),
      );
    });

    it('is removed at once where an administrator left it out', async () => {
      held = [
        { path: join(where, 'Left.cbz'), sizeBytes: 10, modifiedAtMs: 100 },
        { path: here(), sizeBytes: 10, modifiedAtMs: 100 },
      ];
      const kept = keeping();

      await scanKeeping(kept, [here()], [join(where, 'Left.cbz')]);

      expect(removeByPaths).toHaveBeenCalledWith('a-library', [join(where, 'Left.cbz')]);
      expect(kept.setAside).not.toHaveBeenCalled();
    });

    it('sets nothing aside where the whole library has gone, in case it is unmounted', async () => {
      held = [{ path: here(), sizeBytes: 10, modifiedAtMs: 100 }];
      const kept = keeping();

      kept.listMissingSince.mockResolvedValue([join(where, 'Long Gone.cbz')]);

      await scanKeeping(kept, []);

      expect(kept.setAside).not.toHaveBeenCalled();
      expect(kept.listMissingSince).not.toHaveBeenCalled();
      expect(removeByPaths).not.toHaveBeenCalled();
    });
  });

  it('removes nothing, and says so, when the library’s folder comes back empty', async () => {
    held = [{ path: join(where, 'Loose Volume.cbz'), sizeBytes: 10, modifiedAtMs: 100 }];
    const onProblem = vi.fn();

    const result = await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: { listFiles: () => Promise.resolve({ files: [], unreadable: [] }) },
      store: store(),
      onProblem,
    });

    expect(result.removed).toBe(0);
    expect(removeByPaths).not.toHaveBeenCalled();
    expect(onProblem).toHaveBeenCalledWith(
      where,
      expect.objectContaining({
        code: 'server.library.scanLibrary.nothingWasFoundWhereThisLibrary',
      }),
    );
  });

  it('says why a comic over a gibibyte was left out, and only that', async () => {
    const huge = join(where, 'Huge Volume.cbr');
    const problems: string[] = [];

    await writeFile(huge, 'Rar!');
    await truncate(huge, 1024 ** 3 + 1);

    await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: { listFiles: () => Promise.resolve({ files: listing([huge]), unreadable: [] }) },
      store: store(),
      onProblem: (path, reason) => problems.push(`${path} ${reason.code}`),
    });

    expect(problems).toEqual([`${huge} server.books.openComicRar.thatComicIsLargerThanA`]);
  });

  it('keeps a book under a folder the walk could not read', async () => {
    const sealed = join(where, 'Sealed');

    held = [{ path: join(sealed, 'Hidden.cbz'), sizeBytes: 10, modifiedAtMs: 100 }];

    const result = await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: {
        listFiles: () =>
          Promise.resolve({
            files: listing([join(where, 'Loose Volume.cbz')]),
            unreadable: [sealed],
          }),
      },
      store: store(),
    });

    expect(result.removed).toBe(0);
    expect(removeByPaths).not.toHaveBeenCalled();
  });

  it('reports a file that will not open, and carries on with the rest', async () => {
    const broken = join(where, 'Broken.cbz');
    await writeFile(broken, 'not an archive');

    const problems: string[] = [];
    const result = await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: {
        listFiles: () =>
          Promise.resolve({
            files: listing([broken, join(where, 'Loose Volume.cbz')]),
            unreadable: [],
          }),
      },
      store: store(),
      onProblem: (path) => problems.push(path),
    });

    expect(result.failed).toBe(1);
    expect(result.added).toBe(1);
    expect(problems).toEqual([broken]);
  });

  it('ignores a film sitting in a books library', async () => {
    const result = await scan([join(where, 'The Matrix.mkv')]);

    expect(result.added).toBe(0);
    expect(result.failed).toBe(0);
  });

  it('says it has been scanned, so the shelf can show when', async () => {
    await scan([join(where, 'Loose Volume.cbz')]);

    expect(markScanned).toHaveBeenCalledWith('a-library');
  });

  it('stops where it is told to, rather than reading the rest', async () => {
    const folder = join(where, 'Rent-A-Girlfriend (Digital)');
    const result = await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: {
        listFiles: () =>
          Promise.resolve({
            files: listing([
              join(folder, 'Rent-A-Girlfriend v01 (2020).cbz'),
              join(folder, 'Rent-A-Girlfriend v02 (2020).cbz'),
            ]),
            unreadable: [],
          }),
      },
      store: store(),
      isCancelled: () => chapters.length >= 1,
    });

    expect(result.added).toBe(1);
  });
});

describe('scanBookLibrary, saying what arrived', () => {
  it('takes the year from the folder, which is the book, and not from a chapter inside it', async () => {
    const folder = join(where, 'Rent-A-Girlfriend (Digital)');
    const arrived: ArrivedBook[] = [];

    await scanReporting([join(folder, 'Rent-A-Girlfriend v01 (2020).cbz')], (book) =>
      arrived.push(book),
    );

    expect(arrived[0]?.year).toBeNull();
  });

  it('reports a book once, not once for every chapter inside it', async () => {
    const folder = join(where, 'Rent-A-Girlfriend (Digital)');
    const arrived: ArrivedBook[] = [];

    await scanReporting(
      [
        join(folder, 'Rent-A-Girlfriend v01 (2020).cbz'),
        join(folder, 'Rent-A-Girlfriend v02 (2020).cbz'),
      ],
      (book) => arrived.push(book),
    );

    expect(arrived).toHaveLength(1);
    expect(arrived[0]).toMatchObject({ title: 'Rent-A-Girlfriend' });
  });

  it('reports a loose file as its own book', async () => {
    const arrived: ArrivedBook[] = [];

    await scanReporting([join(where, 'Loose Volume.cbz')], (book) => arrived.push(book));

    expect(arrived.map((book) => book.title)).toEqual(['Loose Volume']);
  });

  it('says nothing about a book already on the shelf when a new chapter turns up', async () => {
    const folder = join(where, 'Rent-A-Girlfriend (Digital)');
    const first = join(folder, 'Rent-A-Girlfriend v01 (2020).cbz');
    const second = join(folder, 'Rent-A-Girlfriend v02 (2020).cbz');
    const arrived: ArrivedBook[] = [];

    held = listing([first]).map((file) => ({
      path: file.path,
      sizeBytes: file.sizeBytes,
      modifiedAtMs: file.modifiedAtMs,
    }));

    await scanReporting([first, second], (book) => arrived.push(book));

    expect(arrived).toEqual([]);
  });
});

describe('a comic that describes itself', () => {
  it('takes the author and the summary its packer left inside it', async () => {
    await scan([join(where, 'Described Volume.cbz')]);

    expect(books[0]).toMatchObject({
      authors: ['Reiji Miyajima'],
      overview: 'A student hires a girlfriend.',
    });
  });

  it('is named by what it says it is, where it stands on the shelf alone', async () => {
    await scan([join(where, 'Described Volume.cbz')]);

    expect(books[0]?.title).toBe('Rent-A-Girlfriend');
  });

  it('names a folder by the series its chapters claim, the way Komga and Kavita do', async () => {
    await scan([join(where, 'A Series Folder', 'v01.cbz')]);

    expect(books[0]?.title).toBe('Rent-A-Girlfriend');
    expect(books[0]?.authors).toEqual(['Reiji Miyajima']);
  });

  it('does not rename a folder after one volume’s own title, which is not the series', async () => {
    await scan([join(where, 'A Titled Volume', 'v01.cbz')]);

    expect(books[0]?.title).toBe('A Titled Volume');
  });

  it('leaves a book that says nothing about itself with nothing made up for it', async () => {
    await scan([join(where, 'Loose Volume.cbz')]);

    expect(books[0]).toMatchObject({ title: 'Loose Volume', authors: [], overview: null });
  });

  it('reads an audiobook as a book to listen to, each track a chapter with its length', async () => {
    vi.mocked(openAudiobook)
      .mockResolvedValueOnce(aTrack(1200, null, 'Part One'))
      .mockResolvedValueOnce(aTrack(900, null, 'Part Two'));

    await scan([
      join(where, 'Dune', '01 - Part One.mp3'),
      join(where, 'Dune', '02 - Part Two.mp3'),
    ]);

    expect(books).toHaveLength(1);
    expect(books[0]).toMatchObject({ title: 'Dune', layout: 'audio', authors: ['Frank Herbert'] });
    expect(
      chapters.map(({ number, title, format, durationSeconds, pageCount }) => ({
        number,
        title,
        format,
        durationSeconds,
        pageCount,
      })),
    ).toEqual([
      { number: 1, title: 'Part One', format: 'mp3', durationSeconds: 1200, pageCount: null },
      { number: 2, title: 'Part Two', format: 'mp3', durationSeconds: 900, pageCount: null },
    ]);
  });

  it('reads a book ripped from CDs as one book, playing the discs in order', async () => {
    vi.mocked(openAudiobook)
      .mockResolvedValueOnce(aTrack(600, null, 'Disc One, Track One'))
      .mockResolvedValueOnce(aTrack(500, null, 'Disc One, Track Two'))
      .mockResolvedValueOnce(aTrack(400, null, 'Disc Two, Track One'));

    await scan([
      join(where, 'Frank Herbert', 'Dune', 'CD1', '01.mp3'),
      join(where, 'Frank Herbert', 'Dune', 'CD1', '02.mp3'),
      join(where, 'Frank Herbert', 'Dune', 'CD2', '01.mp3'),
    ]);

    expect(books).toHaveLength(1);
    expect(books[0]).toMatchObject({ title: 'Dune', layout: 'audio', series: null });
    expect(
      chapters.toSorted((one, other) => one.number - other.number).map(({ title }) => title),
    ).toEqual(['Disc One, Track One', 'Disc One, Track Two', 'Disc Two, Track One']);
  });

  it('keeps the chapters an m4b marks inside itself', async () => {
    vi.mocked(openAudiobook).mockResolvedValueOnce({
      ...aTrack(3600, null),
      marks: [{ title: 'Book One', startSeconds: 0, endSeconds: 3600 }],
    });

    await scan([join(where, 'Dune', 'Dune.m4b')]);

    expect(chapters[0]).toMatchObject({
      format: 'm4b',
      marks: [{ title: 'Book One', startSeconds: 0, endSeconds: 3600 }],
    });
  });

  it('puts a book in the series its folders say, at its place, titled without its number', async () => {
    vi.mocked(openAudiobook).mockResolvedValueOnce({
      ...aTrack(600, null),
      about: { series: null, title: null, authors: [], description: null },
    });

    await scan([join(where, 'Pierce Brown', 'Red Rising', '2 - Golden Son', 'Golden Son.m4b')]);

    expect(books[0]).toMatchObject({
      title: 'Golden Son',
      series: { name: 'Red Rising', position: 2 },
    });
  });

  it('takes the series a book says of itself over its folders', async () => {
    vi.mocked(openAudiobook).mockResolvedValueOnce({
      ...aTrack(600, null),
      about: {
        series: 'Golden Son',
        title: null,
        authors: [],
        description: null,
        partOf: { name: 'Red Rising Saga', position: 2 },
      },
    });

    await scan([join(where, 'Pierce Brown', 'Red Rising', '2 - Golden Son', 'Golden Son.m4b')]);

    expect(books[0]?.series).toEqual({ name: 'Red Rising Saga', position: 2 });
  });

  it('names a track without the shop’s edition', async () => {
    vi.mocked(openAudiobook).mockResolvedValueOnce(aTrack(600, null, 'Red Rising (Unabridged)'));

    await scan([join(where, 'Pierce Brown', 'Red Rising', 'Red Rising.m4b')]);

    expect(chapters[0]?.title).toBe('Red Rising');
  });

  it('puts a book in its author’s folder in no series', async () => {
    await scan([join(where, 'Pierce Brown', 'Golden Son', 'Golden Son.m4b')]);

    expect(books[0]?.series).toBeNull();
  });

  it('takes the author from the folder a book sits in, where its files name none', async () => {
    vi.mocked(openAudiobook).mockResolvedValueOnce({
      ...aTrack(600, null),
      about: { series: null, title: null, authors: [], description: null },
    });

    await scan([join(where, 'An Author', 'A Book', 'A Book.m4b')]);

    expect(books[0]?.authors).toEqual(['An Author']);
  });

  it('asks FFmpeg for the chapters where the tags find no more than one', async () => {
    vi.mocked(openAudiobook).mockResolvedValueOnce({
      ...aTrack(3600, null),
      marks: [{ title: 'Chapter 1', startSeconds: 0, endSeconds: 3600 }],
    });

    const marks = [
      { title: 'Chapter 1', startSeconds: 0, endSeconds: 1800 },
      { title: 'Chapter 2', startSeconds: 1800, endSeconds: 3600 },
    ];
    const readMarks = vi.fn(() => Promise.resolve(marks));

    await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: {
        listFiles: () =>
          Promise.resolve({ files: listing([join(where, 'Dune', 'Dune.m4b')]), unreadable: [] }),
      },
      store: store(),
      readMarks,
    });

    expect(readMarks).toHaveBeenCalledWith(join(where, 'Dune', 'Dune.m4b'), 3600);
    expect(chapters[0]?.marks).toEqual(marks);
  });

  it('keeps the tags’ one chapter where FFmpeg finds no more, or cannot be asked', async () => {
    vi.mocked(openAudiobook).mockResolvedValue({
      ...aTrack(3600, null),
      marks: [{ title: 'Book One', startSeconds: 0, endSeconds: 3600 }],
    });

    await scanBookLibrary({
      libraryId: 'a-library',
      root: where,
      files: {
        listFiles: () =>
          Promise.resolve({ files: listing([join(where, 'Dune', 'Dune.m4b')]), unreadable: [] }),
      },
      store: store(),
      readMarks: () => Promise.reject(new Error('The transcoder is down')),
    });

    expect(chapters[0]?.marks).toEqual([{ title: 'Book One', startSeconds: 0, endSeconds: 3600 }]);
  });

  it('orders tracks by their track number where their names do not say', async () => {
    vi.mocked(openAudiobook).mockResolvedValueOnce(aTrack(60, 7));

    await scan([join(where, 'Dune', 'Opening.mp3')]);

    expect(chapters[0]?.number).toBe(7);
  });

  it('puts a book to read and the same book to hear together, laid out by its text', async () => {
    const folder = join(where, 'Rent-A-Girlfriend (Digital)');

    await scan([
      join(folder, 'Audio Edition.m4b'),
      join(folder, 'Rent-A-Girlfriend v01 (2020).cbz'),
    ]);

    expect(books).toHaveLength(1);
    expect(books[0]?.layout).toBe('fixed');
    expect(chapters.map((chapter) => chapter.format).toSorted()).toEqual(['cbz', 'm4b']);
  });
});
