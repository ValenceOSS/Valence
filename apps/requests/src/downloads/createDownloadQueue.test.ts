import { NOTHING_JUDGED } from '@ValenceRequests/downloads/NOTHING_JUDGED';
import type { FilesJudged } from '@ValenceRequests/downloads/FilesJudged';
import type { FilingBoard } from '@ValenceRequests/downloads/FilingBoard';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryRecordStore } from '@ValenceRequests/stores/createMemoryRecordStore';
import { aDownloadClient } from '@ValenceRequests/testing/aDownloadClient';
import { aSentDownload } from '@ValenceRequests/testing/aSentDownload';
import { IndexerFailure } from '@ValenceRequests/indexers/IndexerFailure';
import { createDownloadQueue } from './createDownloadQueue';
import { createMemoryEventStore } from '@ValenceRequests/events/createMemoryEventStore';
import { DownloadClientFailure } from './DownloadClientFailure';
import type { DownloadStreamFrame } from '@ValenceContracts/schemas/DownloadQueue';
import type { TorrentFile } from './TorrentFile';
import type { ReleaseFile } from '@ValenceRequests/indexers/ReleaseFile';
import type { ClientItem, DownloadClientAdapter } from './DownloadClientAdapter';
import type { DownloadClientRecord } from './DownloadClientRecord';
import type { SentDownloadRecord } from './SentDownloadRecord';
import type { Indexer } from '@ValenceContracts/schemas/Indexer';
import type { TorrentLayout } from '@ValenceRequests/downloads/TorrentLayout';

const AT = new Date('2026-09-19T00:00:00.000Z');

const INDEXER_ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

const HASH = 'c12fe1c06bba254a9dc9f519b335aa7c1367a88a';

const QBITTORRENT = aDownloadClient();

/**
 * What a client says about one download.
 */
const anItem = (overrides: Partial<ClientItem> = {}): ClientItem => ({
  remoteId: HASH,
  title: 'Dune',
  state: 'downloading',
  problem: null,
  progress: 0.5,
  sizeBytes: 1000,
  doneBytes: 500,
  downloadBytesPerSecond: 100,
  uploadBytesPerSecond: 5,
  secondsLeft: 5,
  seeds: 9,
  peers: 2,
  uploadedBytes: null,
  seedingSeconds: null,
  path: null,
  ...overrides,
});

const LAID_OUT: TorrentLayout = {
  pieceBytes: 4_194_304,
  files: [{ name: 'Episode/Episode.mkv', offsetBytes: 0, sizeBytes: 1000, isWanted: true }],
};

/**
 * A client that lists what it is given.
 */
const anAdapter = (items: ClientItem[] = []) => {
  const adapter = {
    version: vi.fn(() => Promise.resolve('v5')),
    add: vi.fn((file: ReleaseFile, title: string, category: string) => {
      void file;
      void title;
      void category;

      return Promise.resolve(HASH);
    }),
    list: vi.fn(() => Promise.resolve(items)),
    speeds: vi.fn(() => Promise.resolve({ downloadBytesPerSecond: 900, uploadBytesPerSecond: 40 })),
    pause: vi.fn((remoteId: string) => {
      void remoteId;

      return Promise.resolve();
    }),
    resume: vi.fn((remoteId: string) => {
      void remoteId;

      return Promise.resolve();
    }),
    remove: vi.fn((remoteId: string, deleteData: boolean) => {
      void remoteId;
      void deleteData;

      return Promise.resolve();
    }),
    recheck: vi.fn((remoteId: string) => {
      void remoteId;

      return Promise.resolve();
    }),
    layout: vi.fn((remoteId: string) => {
      void remoteId;

      return Promise.resolve<TorrentLayout | null>(LAID_OUT);
    }),
  } satisfies DownloadClientAdapter;

  return adapter;
};

/**
 * A queue over the clients and downloads given, each client speaking through the one adapter.
 */
const aQueue = ({
  clients = [QBITTORRENT],
  sent = [],
  adapter = anAdapter(),
  indexers = [],
  listIndexers = () => Promise.resolve(indexers),
  fetchRelease = vi.fn((indexerId: string, url: string) => {
    void indexerId;
    void url;

    return Promise.resolve<ReleaseFile | null>({ kind: 'torrent', bytes: new Uint8Array([1]) });
  }),
  judgeFiles,
  refusesUnknownFiles,
  board,
}: {
  clients?: DownloadClientRecord[];
  sent?: SentDownloadRecord[];
  adapter?: ReturnType<typeof anAdapter>;
  indexers?: Pick<
    Indexer,
    'id' | 'name' | 'privacy' | 'removesWhenDone' | 'seedSeconds' | 'seedRatio'
  >[];
  listIndexers?: () => Promise<
    Pick<Indexer, 'id' | 'name' | 'privacy' | 'removesWhenDone' | 'seedSeconds' | 'seedRatio'>[]
  >;
  fetchRelease?: (indexerId: string, url: string) => Promise<ReleaseFile | null>;
  judgeFiles?: (record: SentDownloadRecord, videos: readonly string[]) => Promise<FilesJudged>;
  refusesUnknownFiles?: () => Promise<boolean>;
  board?: Pick<FilingBoard, 'stateOf' | 'progressOf'>;
} = {}) => {
  const store = createMemoryRecordStore(clients);
  const downloads = createMemoryRecordStore(sent);
  const events = createMemoryEventStore(() => AT);
  const waits: { run: () => void; afterMs: number; isCancelled: boolean }[] = [];
  const schedule = vi.fn((run: () => void, afterMs: number) => {
    const wait = { run, afterMs, isCancelled: false };

    waits.push(wait);

    return () => {
      wait.isCancelled = true;
    };
  });
  const queue = createDownloadQueue({
    clients: { records: () => store.list(), adapterOf: () => adapter },
    downloads,
    events,
    indexers: { records: listIndexers },
    fetchRelease,
    ...(judgeFiles === undefined ? {} : { judgeFiles }),
    ...(refusesUnknownFiles === undefined ? {} : { refusesUnknownFiles }),
    ...(board === undefined ? {} : { board }),
    now: () => AT,
    schedule,
  });

  return { queue, store, downloads, events, adapter, fetchRelease, waits };
};

const SEND = {
  indexerId: INDEXER_ID,
  url: 'http://jackett/dl/1',
  title: 'Dune',
  protocol: 'torrent' as const,
  libraryKind: 'movies' as const,
  sizeBytes: 1000,
  indexerName: 'Jackett',
};

/**
 * A client that lists the download given, and knows the files the torrent holds.
 */
const aSortingAdapter = (files: TorrentFile[] | null) => ({
  ...anAdapter([anItem()]),
  files: vi.fn((remoteId: string) => {
    void remoteId;

    return Promise.resolve(files);
  }),
  skip: vi.fn((remoteId: string, indices: readonly number[]) => {
    void remoteId;
    void indices;

    return Promise.resolve();
  }),
  want: vi.fn((remoteId: string, indices: readonly number[]) => {
    void remoteId;
    void indices;

    return Promise.resolve();
  }),
});

describe('createDownloadQueue', () => {
  it('says which downloads a request fetched, and which are importing or lined up to', async () => {
    const forRequest = aSentDownload({ state: 'done', requestId: 'a-request' });
    const byHand = aSentDownload({ id: '6f0c1a28-7d4f-4a7e-9a2b-1c2d3e4f5a6b', state: 'done' });
    const { queue } = aQueue({
      sent: [forRequest, byHand],
      board: {
        stateOf: (id) => (id === forRequest.id ? 'importing' : id === byHand.id ? 'waiting' : null),
        progressOf: (id) =>
          id === forRequest.id
            ? { how: 'copying', name: 'Dune.mkv', into: '/f', doneBytes: 1, totalBytes: 2 }
            : null,
      },
    });

    const shown = (await queue.queue()).downloads;

    expect(shown.find((one) => one.id === forRequest.id)).toMatchObject({
      isForRequest: true,
      filing: 'importing',
      filingProgress: { how: 'copying', doneBytes: 1, totalBytes: 2 },
    });
    expect(shown.find((one) => one.id === byHand.id)).toMatchObject({
      isForRequest: false,
      filing: 'waiting',
    });
  });

  it('says a request’s download somebody imported into a library by hand is theirs, not the request’s', async () => {
    const { queue } = aQueue({
      sent: [aSentDownload({ state: 'done', requestId: 'a-request', libraryId: 'films' })],
    });

    expect((await queue.queue()).downloads[0]?.isForRequest).toBe(false);
  });

  it('says a download no request needs any more is not for one, so it is imported by hand', async () => {
    const { queue } = aQueue({
      sent: [aSentDownload({ state: 'done', requestId: 'a-request', isUnneeded: true })],
    });

    expect((await queue.queue()).downloads[0]?.isForRequest).toBe(false);
  });

  describe('leaving out what no library takes', () => {
    it('leaves a torrent’s notes and samples out once, and fetches the rest', async () => {
      const adapter = aSortingAdapter([
        { index: 0, name: 'Dune/Dune.2021.mkv' },
        { index: 1, name: 'Dune/QUOKKA.txt' },
        { index: 2, name: 'Dune/Sample/sample.mkv' },
      ]);
      const { queue, downloads } = aQueue({ sent: [aSentDownload()], adapter });

      await queue.check();
      await queue.check();

      expect(adapter.skip).toHaveBeenCalledTimes(1);
      expect(adapter.skip).toHaveBeenCalledWith(HASH, [1, 2]);
      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        state: 'downloading',
        filesChecked: true,
      });
    });

    it('throws out a torrent that holds a program, saying which', async () => {
      const adapter = aSortingAdapter([
        { index: 0, name: 'Dune/Dune.2021.1080p.mkv.exe' },
        { index: 1, name: 'Dune/Dune.2021.1080p.mkv.lnk' },
      ]);
      const { queue, downloads, events } = aQueue({ sent: [aSentDownload()], adapter });

      await queue.check();

      const problem =
        'It contains a program, Dune/Dune.2021.1080p.mkv.exe, which no film, series, album or book should include';

      expect(adapter.remove).toHaveBeenCalledWith(HASH, true);
      expect(adapter.skip).not.toHaveBeenCalled();
      expect(await downloads.find(aSentDownload().id)).toMatchObject({ state: 'failed', problem });
      expect(await events.pending()).toMatchObject([{ kind: 'failed', problem }]);
    });

    it('leaves out the tracks of an album the judge says are not wanted, as for one song', async () => {
      const judgeFiles = vi.fn(() =>
        Promise.resolve<FilesJudged>({
          refusal: null,
          skipping: ['The Wall/01 - In the Flesh.flac'],
        }),
      );
      const adapter = aSortingAdapter([
        { index: 0, name: 'The Wall/01 - In the Flesh.flac' },
        { index: 1, name: 'The Wall/06 - Comfortably Numb.flac' },
        { index: 2, name: 'The Wall/cover.jpg' },
      ]);
      const { queue } = aQueue({
        sent: [aSentDownload({ libraryKind: 'music' })],
        adapter,
        judgeFiles,
      });

      await queue.check();

      expect(judgeFiles).toHaveBeenCalledWith(
        expect.objectContaining({ id: aSentDownload().id }),
        [],
        ['The Wall/01 - In the Flesh.flac', 'The Wall/06 - Comfortably Numb.flac'],
      );
      expect(adapter.skip).toHaveBeenCalledWith(HASH, [0]);
    });

    it('lets back in the tracks the judge says another song in the torrent needs', async () => {
      const judgeFiles = vi.fn(() =>
        Promise.resolve<FilesJudged>({
          refusal: null,
          skipping: ['The Wall/01 - In the Flesh.flac'],
          letting: ['The Wall/06 - Comfortably Numb.flac'],
        }),
      );
      const adapter = aSortingAdapter([
        { index: 0, name: 'The Wall/01 - In the Flesh.flac' },
        { index: 1, name: 'The Wall/06 - Comfortably Numb.flac' },
      ]);
      const { queue } = aQueue({
        sent: [aSentDownload({ libraryKind: 'music' })],
        adapter,
        judgeFiles,
      });

      await queue.check();

      expect(adapter.want).toHaveBeenCalledWith(HASH, [1]);
      expect(adapter.skip).toHaveBeenCalledWith(HASH, [0]);
    });

    it('looks at a torrent’s files again when another request is sent the same torrent', async () => {
      const { queue, downloads } = aQueue();
      const first = await queue.send(SEND);

      await downloads.update('id' in first ? first.id : '', { filesChecked: true });
      await queue.send(SEND);

      expect((await downloads.list())[0]?.filesChecked).toBe(false);
    });

    it('throws out a torrent whose videos are not what was asked for, saying why', async () => {
      const judgeFiles = vi.fn(() =>
        Promise.resolve<FilesJudged>({
          refusal: verbatimMessage(
            'Its file, Dune.1080p.mkv, is 1080p, which this profile doesn’t allow',
          ),
          skipping: [],
        }),
      );
      const adapter = aSortingAdapter([
        { index: 0, name: 'Dune/Dune.1080p.mkv' },
        { index: 1, name: 'Dune/Sample/Dune.sample.mkv' },
        { index: 2, name: 'Dune/Dune.srt' },
      ]);
      const { queue, downloads } = aQueue({ sent: [aSentDownload()], adapter, judgeFiles });

      await queue.check();

      expect(judgeFiles).toHaveBeenCalledWith(
        expect.objectContaining({ id: aSentDownload().id }),
        ['Dune/Dune.1080p.mkv'],
        [],
      );
      expect(adapter.remove).toHaveBeenCalledWith(HASH, true);
      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        state: 'failed',
        problem: 'Its file, Dune.1080p.mkv, is 1080p, which this profile doesn’t allow',
      });
    });

    it('looks at the files again later where they could not be judged', async () => {
      const adapter = aSortingAdapter([{ index: 0, name: 'Dune/Dune.1080p.mkv' }]);
      const { queue, downloads } = aQueue({
        sent: [aSentDownload()],
        adapter,
        judgeFiles: () => Promise.reject(new Error('the request is not known yet')),
      });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
      expect(adapter.skip).not.toHaveBeenCalled();
      expect((await downloads.find(aSentDownload().id))?.filesChecked).toBe(false);
    });

    it('keeps a torrent whose videos are what was asked for', async () => {
      const adapter = aSortingAdapter([{ index: 0, name: 'Dune/Dune.2160p.mkv' }]);
      const { queue, downloads } = aQueue({
        sent: [aSentDownload()],
        adapter,
        judgeFiles: () => Promise.resolve(NOTHING_JUDGED),
      });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
      expect((await downloads.find(aSentDownload().id))?.filesChecked).toBe(true);
    });

    it('leaves out the videos the request says it does not need, beside what is never worth fetching', async () => {
      const adapter = aSortingAdapter([
        { index: 0, name: 'Show.S01/Show.S01E01.mkv' },
        { index: 1, name: 'Show.S01/Show.S01E02.mkv' },
        { index: 2, name: 'Show.S01/Show.S01.nfo' },
      ]);
      const { queue } = aQueue({
        sent: [aSentDownload()],
        adapter,
        judgeFiles: () =>
          Promise.resolve({ refusal: null, skipping: ['Show.S01/Show.S01E01.mkv'] }),
      });

      await queue.check();

      expect(adapter.skip).toHaveBeenCalledWith(HASH, [2, 0]);
    });

    it('throws out a torrent that holds nothing a library takes', async () => {
      const { queue, downloads } = aQueue({
        sent: [aSentDownload()],
        adapter: aSortingAdapter([{ index: 0, name: 'Dune.rar' }]),
      });

      await queue.check();

      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        state: 'failed',
        problem: 'It contains nothing Valence can import',
      });
    });

    it('keeps a torrent of files it does not know once that rule is turned off', async () => {
      const adapter = aSortingAdapter([{ index: 0, name: 'Dune.rar' }]);
      const { queue, downloads } = aQueue({
        sent: [aSentDownload()],
        adapter,
        refusesUnknownFiles: () => Promise.resolve(false),
      });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
      expect(adapter.skip).not.toHaveBeenCalled();
      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        state: 'downloading',
        filesChecked: true,
      });
    });

    it('goes by what the client says for itself over the default', async () => {
      const kept = aSortingAdapter([{ index: 0, name: 'Dune.rar' }]);
      const keeping = aQueue({
        clients: [{ ...QBITTORRENT, giveUpRules: { refusesUnknownFiles: false } }],
        sent: [aSentDownload()],
        adapter: kept,
      });

      await keeping.queue.check();

      expect(kept.remove).not.toHaveBeenCalled();

      const thrown = aSortingAdapter([{ index: 0, name: 'Dune.rar' }]);
      const throwing = aQueue({
        clients: [{ ...QBITTORRENT, giveUpRules: { refusesUnknownFiles: true } }],
        sent: [aSentDownload()],
        adapter: thrown,
        refusesUnknownFiles: () => Promise.resolve(false),
      });

      await throwing.queue.check();

      expect(thrown.remove).toHaveBeenCalled();
    });

    it('waits for a magnet link to say what it holds, and leaves usenet be', async () => {
      const waiting = aSortingAdapter(null);
      const magnet = aQueue({ sent: [aSentDownload()], adapter: waiting });

      await magnet.queue.check();

      expect(waiting.skip).not.toHaveBeenCalled();
      expect((await magnet.downloads.find(aSentDownload().id))?.filesChecked).toBe(false);

      const usenet = aSortingAdapter([{ index: 0, name: 'Dune.exe' }]);
      const nzb = aQueue({ sent: [aSentDownload({ protocol: 'usenet' })], adapter: usenet });

      await nzb.queue.check();

      expect(usenet.files).not.toHaveBeenCalled();
    });
  });

  describe('sending', () => {
    it('fetches the release and hands it to the first torrent client that is on', async () => {
      const second = aDownloadClient({
        id: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
        name: 'Second',
        priority: 30,
      });
      const { queue, downloads, events, adapter, fetchRelease } = aQueue({
        clients: [
          second,
          aDownloadClient({
            id: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
            name: 'Off',
            priority: 1,
            isEnabled: false,
          }),
          aDownloadClient({
            id: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
            name: 'SAB',
            kind: 'sabnzbd',
            priority: 1,
          }),
          QBITTORRENT,
        ],
      });

      const sent = await queue.send(SEND);

      expect(fetchRelease).toHaveBeenCalledWith(INDEXER_ID, 'http://jackett/dl/1');
      expect(adapter.add).toHaveBeenCalledWith(
        { kind: 'torrent', bytes: new Uint8Array([1]) },
        'Dune',
        'valence-films',
      );
      expect(sent).toMatchObject({
        clientId: QBITTORRENT.id,
        clientName: 'qBittorrent',
        title: 'Dune',
        indexerName: 'Jackett',
        state: 'queued',
        progress: 0,
        sizeBytes: 1000,
        sentAt: AT.toISOString(),
      });
      expect((await downloads.list())[0]).toMatchObject({ remoteId: HASH, indexerId: INDEXER_ID });
      expect(await events.pending()).toEqual([
        {
          id: 1,
          kind: 'started',
          title: 'Dune',
          clientName: 'qBittorrent',
          at: AT.toISOString(),
        },
      ]);
    });

    it('hands a magnet link over as it is', async () => {
      const { queue, adapter, fetchRelease } = aQueue();

      await queue.send({ ...SEND, url: 'magnet:?xt=urn:btih:x' });

      expect(fetchRelease).not.toHaveBeenCalled();
      expect(adapter.add).toHaveBeenCalledWith(
        { kind: 'magnet', url: 'magnet:?xt=urn:btih:x' },
        'Dune',
        'valence-films',
      );
    });

    it('files a release under the category for the kind of library it is for', async () => {
      const { queue, adapter, downloads } = aQueue();

      expect(await queue.send({ ...SEND, libraryKind: 'shows' })).toMatchObject({
        libraryKind: 'shows',
      });
      expect(adapter.add.mock.calls[0]?.[2]).toBe('valence-series');
      expect((await downloads.list())[0]?.libraryKind).toBe('shows');
    });

    it('remembers the library a release is for, even one sent before', async () => {
      const { queue, downloads } = aQueue();
      const library = { id: 'films', path: '/media/Films' };

      await queue.send(SEND);
      await queue.send({ ...SEND, library });

      expect(await downloads.list()).toMatchObject([
        { libraryId: 'films', libraryPath: '/media/Films', filedInto: null },
      ]);

      const [kept] = await downloads.list();

      await downloads.update(kept?.id ?? '', { filedInto: '/media/Films/Dune (2021)' });
      await queue.send({ ...SEND, library: { id: 'other', path: '/media/Other' } });

      expect((await downloads.list())[0]?.libraryId).toBe('films');
    });

    it('sends to the client asked for', async () => {
      const chosen = aDownloadClient({
        id: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
        name: 'Chosen',
        priority: 40,
      });
      const { queue } = aQueue({ clients: [QBITTORRENT, chosen] });

      expect(await queue.send({ ...SEND, clientId: chosen.id })).toMatchObject({
        clientName: 'Chosen',
      });
    });

    it('sends a Soulseek release back to the client that found it', async () => {
      const soulseek = (id: string, name: string, priority: number) =>
        aDownloadClient({
          id,
          name,
          priority,
          kind: 'plugin',
          plugin: { id: 'soulseek', clientId: 'slskd', protocol: 'soulseek' },
        });
      const first = soulseek('6ba7b810-9dad-11d1-80b4-00c04fd430c8', 'Home slskd', 10);
      const finder = soulseek('6ba7b811-9dad-11d1-80b4-00c04fd430c8', 'Seedbox slskd', 50);
      const fetched = vi.fn(() =>
        Promise.resolve({ kind: 'found' as const, ref: 'user/Homogenic' }),
      );
      const { queue } = aQueue({ clients: [QBITTORRENT, first, finder], fetchRelease: fetched });

      expect(
        await queue.send({
          ...SEND,
          protocol: 'soulseek',
          indexerId: finder.id,
          url: 'user/Homogenic',
          libraryKind: 'music',
        }),
      ).toMatchObject({ clientName: 'Seedbox slskd' });
      expect(fetched).toHaveBeenCalledWith(finder.id, 'user/Homogenic');
    });

    it('says why nothing could take it', async () => {
      expect(await aQueue({ clients: [] }).queue.send(SEND)).toEqual({
        refused: 'No torrent client is set up and turned on',
        problemCode: null,
        isTheRelease: false,
      });
      expect(await aQueue().queue.send({ ...SEND, protocol: 'usenet' })).toEqual({
        refused: 'No usenet client is set up and turned on',
        problemCode: null,
        isTheRelease: false,
      });
      expect(
        await aQueue({ clients: [aDownloadClient({ isEnabled: false })] }).queue.send({
          ...SEND,
          clientId: QBITTORRENT.id,
        }),
      ).toEqual({
        refused: 'That download client isn’t set up, or is turned off',
        problemCode: null,
        isTheRelease: false,
      });
      expect(
        await aQueue().queue.send({ ...SEND, protocol: 'usenet', clientId: QBITTORRENT.id }),
      ).toEqual({
        refused: 'qBittorrent can’t download usenet releases',
        problemCode: null,
        isTheRelease: false,
      });
    });

    it('says why the release could not be fetched', async () => {
      const failing = (error: Error) =>
        aQueue({ fetchRelease: () => Promise.reject(error) }).queue.send(SEND);

      expect(await failing(new IndexerFailure(verbatimMessage('The site returned 410')))).toEqual({
        refused: 'The site returned 410',
        problemCode: null,
        isTheRelease: true,
      });
      expect(
        await failing(
          new IndexerFailure(
            verbatimMessage('The site’s Cloudflare refuses this address outright'),
            'CloudflareRefusesAddress',
          ),
        ),
      ).toEqual({
        refused: 'The site’s Cloudflare refuses this address outright',
        problemCode: 'CloudflareRefusesAddress',
        isTheRelease: true,
      });
      expect(await failing(new Error('boom'))).toEqual({
        refused: 'Couldn’t download the release.',
        problemCode: null,
        isTheRelease: true,
      });
      expect(await aQueue({ fetchRelease: () => Promise.resolve(null) }).queue.send(SEND)).toEqual({
        refused: 'The indexer that found it has been removed',
        problemCode: null,
        isTheRelease: true,
      });
    });

    it('says why the client would not take it', async () => {
      const refusing = anAdapter();

      refusing.add.mockRejectedValueOnce(
        new DownloadClientFailure(verbatimMessage('qBittorrent rejected the torrent')),
      );
      refusing.add.mockRejectedValueOnce(new Error('boom'));
      refusing.add.mockRejectedValueOnce(
        new DownloadClientFailure(
          verbatimMessage('Couldn’t connect to qBittorrent'),
          'DownloadClientUnreachable',
        ),
      );
      refusing.add.mockRejectedValueOnce(
        new DownloadClientFailure(verbatimMessage('Nobody sharing it is about'), null, true),
      );

      const { queue } = aQueue({ adapter: refusing });

      expect(await queue.send(SEND)).toEqual({
        refused: 'qBittorrent rejected the torrent',
        problemCode: null,
        isTheRelease: false,
      });
      expect(await queue.send(SEND)).toEqual({
        refused: 'Couldn’t reach the download client',
        problemCode: null,
        isTheRelease: false,
      });
      expect(await queue.send(SEND)).toEqual({
        refused: 'Couldn’t connect to qBittorrent',
        problemCode: 'DownloadClientUnreachable',
        isTheRelease: false,
      });
      expect(await queue.send(SEND)).toMatchObject({ isTheRelease: true });
    });

    it('keeps one download for a release sent twice', async () => {
      const { queue, downloads, events } = aQueue();

      await queue.send(SEND);
      await queue.send(SEND);

      expect(await downloads.list()).toHaveLength(1);
      expect(await events.pending()).toHaveLength(1);
    });
  });

  describe('following', () => {
    it('reads each download as its client reports it, and how fast the client is going', async () => {
      const { queue, downloads } = aQueue({
        sent: [aSentDownload({ state: 'queued', progress: 0 })],
        adapter: anAdapter([anItem({ remoteId: HASH.toUpperCase() })]),
      });

      await queue.check();

      const read = await queue.queue();

      expect(read.clients).toEqual([
        {
          id: QBITTORRENT.id,
          name: 'qBittorrent',
          kind: 'qbittorrent',
          isEnabled: true,
          isReachable: true,
          problem: null,
          problemCode: null,
          downloadBytesPerSecond: 900,
          uploadBytesPerSecond: 40,
          checkedAt: AT.toISOString(),
        },
      ]);
      expect(read.downloads[0]).toMatchObject({
        state: 'downloading',
        progress: 0.5,
        doneBytes: 500,
        downloadBytesPerSecond: 100,
        uploadBytesPerSecond: 5,
        secondsLeft: 5,
        seeds: 9,
        peers: 2,
      });
      expect(read.checkedAt).toBe(AT.toISOString());
      expect((await downloads.list())[0]?.state).toBe('downloading');
    });

    it('shows progress by the second, but keeps it only once it has moved a percent', async () => {
      const kept = aSentDownload({ progress: 0.5, updatedAt: '2026-09-18T00:00:00.000Z' });
      const { queue, downloads } = aQueue({
        sent: [kept],
        adapter: anAdapter([anItem({ progress: 0.505, doneBytes: 505 })]),
      });

      await queue.check();

      expect((await queue.queue()).downloads[0]?.progress).toBe(0.505);
      expect(await downloads.find(kept.id)).toEqual(kept);
    });

    it('keeps a new size, even without progress', async () => {
      const kept = aSentDownload({ sizeBytes: null });
      const { queue, downloads } = aQueue({ sent: [kept], adapter: anAdapter([anItem()]) });

      await queue.check();

      expect((await downloads.find(kept.id))?.sizeBytes).toBe(1000);
    });

    it('says once that a download failed, and why', async () => {
      const { queue, events } = aQueue({
        sent: [aSentDownload()],
        adapter: anAdapter([
          anItem({ state: 'failed', problem: verbatimMessage('qBittorrent can’t find its files') }),
        ]),
      });

      await queue.check();
      await queue.check();

      expect(await events.pending()).toEqual([
        expect.objectContaining({
          kind: 'failed',
          problem: verbatimMessage('qBittorrent can’t find its files'),
        }),
      ]);
    });

    it('gives a reason for a failure the client did not explain', async () => {
      const { queue, events } = aQueue({
        sent: [aSentDownload()],
        adapter: anAdapter([anItem({ state: 'failed', problem: null })]),
      });

      await queue.check();

      expect(await events.pending()).toMatchObject([
        { problem: 'qBittorrent reports that it failed' },
      ]);
    });

    it('notes when a download first moved, once, so its speed is measured from then', async () => {
      const waiting = aSentDownload({ startedAt: null, doneBytes: 0, progress: 0 });
      const { queue, downloads } = aQueue({
        sent: [waiting],
        adapter: anAdapter([anItem({ progress: 0.001, doneBytes: 1 })]),
      });

      await queue.check();

      expect((await downloads.find(waiting.id))?.startedAt).toBe(AT.toISOString());
    });

    it('notes when a download finished', async () => {
      const kept = aSentDownload();
      const { queue, downloads } = aQueue({
        sent: [kept],
        adapter: anAdapter([anItem({ state: 'done', progress: 1 })]),
      });

      await queue.check();

      expect(await downloads.find(kept.id)).toMatchObject({
        state: 'done',
        finishedAt: AT.toISOString(),
      });
    });

    it('keeps where its client put a download, once it says', async () => {
      const kept = aSentDownload();
      const { queue, downloads } = aQueue({
        sent: [kept],
        adapter: anAdapter([anItem({ path: '/downloads/valence/Dune' })]),
      });

      await queue.check();

      expect((await downloads.find(kept.id))?.contentPath).toBe('/downloads/valence/Dune');
    });

    it('forgets a download its client no longer lists before it finished, rather than failing and deleting it', async () => {
      const unfinished = aSentDownload({ sentAt: '2026-09-18T23:58:00.000Z' });
      const finished = aSentDownload({
        id: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
        remoteId: 'other',
        state: 'done',
      });
      const { queue, downloads, events } = aQueue({
        sent: [
          unfinished,
          finished,
          aSentDownload({
            id: '6ba7b819-9dad-11d1-80b4-00c04fd430c8',
            remoteId: 'new',
            sentAt: AT.toISOString(),
          }),
        ],
      });

      await queue.check();

      expect(await downloads.find(unfinished.id)).toBeNull();
      expect(await downloads.find(finished.id)).toEqual(finished);
      expect((await downloads.find('6ba7b819-9dad-11d1-80b4-00c04fd430c8'))?.state).toBe(
        'downloading',
      );
      expect(await events.pending()).toMatchObject([
        { kind: 'failed', problem: 'It’s no longer in qBittorrent' },
      ]);
    });

    it('says why a client could not be asked, and leaves its downloads be', async () => {
      const unreachable = anAdapter();

      unreachable.list.mockRejectedValueOnce(
        new DownloadClientFailure(verbatimMessage('Couldn’t connect to qBittorrent')),
      );
      unreachable.list.mockRejectedValueOnce(new Error('boom'));

      const kept = aSentDownload();
      const { queue, downloads } = aQueue({ sent: [kept], adapter: unreachable });

      await queue.check();

      expect((await queue.queue()).clients[0]).toMatchObject({
        isReachable: false,
        problem: 'Couldn’t connect to qBittorrent',
        downloadBytesPerSecond: null,
      });

      await queue.check();

      expect((await queue.queue()).clients[0]?.problem).toEqual(
        'Couldn’t reach the download client',
      );
      expect(await downloads.find(kept.id)).toEqual(kept);
    });

    it('asks a switched-off client only while it still has downloads', async () => {
      const off = aDownloadClient({ isEnabled: false });
      const idle = aQueue({ clients: [off] });

      await idle.queue.check();

      expect(idle.adapter.list).not.toHaveBeenCalled();
      expect((await idle.queue.queue()).clients[0]?.checkedAt).toBeNull();

      const busy = aQueue({
        clients: [off],
        sent: [aSentDownload()],
        adapter: anAdapter([anItem()]),
      });

      await busy.queue.check();

      expect(busy.adapter.list).toHaveBeenCalled();
    });

    it('asks once for checks that overlap', async () => {
      const { queue, adapter } = aQueue({ sent: [aSentDownload()] });

      await Promise.all([queue.check(), queue.check()]);

      expect(adapter.list).toHaveBeenCalledTimes(1);
    });

    it('lists the newest downloads first, naming a client that has gone', async () => {
      const { queue } = aQueue({
        clients: [],
        sent: [
          aSentDownload({
            id: '6ba7b815-9dad-11d1-80b4-00c04fd430c8',
            title: 'Old',
            sentAt: '2026-09-17T00:00:00.000Z',
          }),
          aSentDownload({ title: 'New' }),
        ],
      });

      const { downloads } = await queue.queue();

      expect(downloads.map((download) => download.title)).toEqual(['New', 'Old']);
      expect(downloads[0]?.clientName).toBe('A removed download client');
      expect(downloads[0]?.downloadBytesPerSecond).toBeNull();
    });

    it('sorts clients by priority, then name', async () => {
      const { queue } = aQueue({
        clients: [
          aDownloadClient({ id: '6ba7b816-9dad-11d1-80b4-00c04fd430c8', name: 'B' }),
          aDownloadClient({ id: '6ba7b817-9dad-11d1-80b4-00c04fd430c8', name: 'A' }),
          aDownloadClient({ id: '6ba7b818-9dad-11d1-80b4-00c04fd430c8', name: 'C', priority: 1 }),
        ],
      });

      expect((await queue.queue()).clients.map((client) => client.name)).toEqual(['C', 'A', 'B']);
    });
  });

  describe('acting on a download', () => {
    it('pauses and resumes a download in its client', async () => {
      const kept = aSentDownload();
      const { queue, adapter } = aQueue({
        sent: [kept],
        adapter: anAdapter([anItem({ state: 'paused' })]),
      });

      expect(await queue.pause(kept.id)).toMatchObject({ id: kept.id, state: 'paused' });
      expect(adapter.pause).toHaveBeenCalledWith(HASH);

      await queue.resume(kept.id);

      expect(adapter.resume).toHaveBeenCalledWith(HASH);
    });

    it('says why a client would not pause it, and knows nothing of a download it never sent', async () => {
      const refusing = anAdapter();

      refusing.pause.mockRejectedValueOnce(
        new DownloadClientFailure(verbatimMessage('qBittorrent returned 409')),
      );
      refusing.pause.mockRejectedValueOnce(new Error('boom'));

      const kept = aSentDownload();
      const { queue } = aQueue({ sent: [kept], adapter: refusing });

      expect(await queue.pause(kept.id)).toEqual({ refused: 'qBittorrent returned 409' });
      expect(await queue.pause(kept.id)).toEqual({ refused: 'Couldn’t reach the download client' });
      expect(await queue.pause('nothing')).toBeNull();
    });

    it('knows nothing of a download whose client has gone', async () => {
      const { queue } = aQueue({ clients: [], sent: [aSentDownload()] });

      expect(await queue.resume(aSentDownload().id)).toBeNull();
    });

    it('says nothing where the download went while it was being paused', async () => {
      const kept = aSentDownload();
      const { queue, downloads, adapter } = aQueue({ sent: [kept] });

      adapter.pause.mockImplementationOnce(async () => {
        await downloads.remove(kept.id);
      });

      expect(await queue.pause(kept.id)).toBeNull();
    });

    it('asks its client to check a download again, and counts it as being worked on', async () => {
      const kept = aSentDownload({ state: 'done' });
      const { queue, downloads, adapter } = aQueue({ sent: [kept] });

      expect(await queue.recheck(kept.id)).toBe(true);
      expect(adapter.recheck).toHaveBeenCalledWith(HASH);
      expect(adapter.resume).toHaveBeenCalledWith(HASH);
      expect((await downloads.find(kept.id))?.state).toBe('processing');
    });

    it('says how a torrent is laid out, or nothing where its client cannot say', async () => {
      const refusing = anAdapter();

      refusing.layout.mockRejectedValueOnce(new Error('boom'));

      const kept = aSentDownload();

      expect(await aQueue({ sent: [kept] }).queue.layoutOf(kept.id)).toEqual(LAID_OUT);
      expect(await aQueue({ sent: [kept], adapter: refusing }).queue.layoutOf(kept.id)).toBeNull();
      expect(await aQueue({ sent: [] }).queue.layoutOf(kept.id)).toBeNull();
    });

    it('says where a client would not check a download again, or it is not there', async () => {
      const refusing = anAdapter();

      refusing.recheck.mockRejectedValueOnce(new Error('boom'));

      const kept = aSentDownload({ state: 'done' });

      expect(await aQueue({ sent: [kept], adapter: refusing }).queue.recheck(kept.id)).toBe(false);
      expect(await aQueue({ sent: [] }).queue.recheck(kept.id)).toBe(false);
    });

    it('removes a download from its client and from the queue', async () => {
      const kept = aSentDownload();
      const { queue, downloads, adapter } = aQueue({ sent: [kept] });

      expect(await queue.remove(kept.id, true)).toBe(true);
      expect(adapter.remove).toHaveBeenCalledWith(HASH, true);
      expect(await downloads.list()).toEqual([]);
      expect(await queue.remove(kept.id, false)).toBe(false);
    });

    it('keeps a download its client would not remove, saying why', async () => {
      const refusing = anAdapter();

      refusing.remove.mockRejectedValueOnce(
        new DownloadClientFailure(verbatimMessage('Couldn’t connect to qBittorrent')),
      );
      refusing.remove.mockRejectedValueOnce(new Error('boom'));

      const kept = aSentDownload();
      const { queue, downloads } = aQueue({ sent: [kept], adapter: refusing });

      expect(await queue.remove(kept.id, false)).toEqual({
        refused: 'Couldn’t connect to qBittorrent',
      });
      expect(await queue.remove(kept.id, false)).toEqual({
        refused: 'Couldn’t reach the download client',
      });
      expect(await downloads.list()).toEqual([kept]);
    });
  });

  describe('listening', () => {
    it('tells a listener the queue straight away, with any events not yet acknowledged', async () => {
      const { queue } = aQueue();

      await queue.send(SEND);
      await queue.check();

      const heard: DownloadStreamFrame[] = [];

      queue.listen((frame) => heard.push(frame));

      await vi.waitFor(() => {
        expect(heard.map((frame) => frame.kind)).toEqual(['queue', 'events']);
      });
    });

    it('tells a listener the queue after every check, until it stops listening', async () => {
      const { queue } = aQueue({ sent: [aSentDownload()], adapter: anAdapter([anItem()]) });
      const heard: DownloadStreamFrame[] = [];
      const stop = queue.listen((frame) => heard.push(frame));

      await vi.waitFor(() => {
        expect(heard).toHaveLength(1);
      });

      await queue.check();

      expect(heard).toHaveLength(2);

      stop();
      await queue.check();

      expect(heard).toHaveLength(2);
    });

    it('forgets events the server has acknowledged', async () => {
      const { queue, events } = aQueue();

      await queue.send(SEND);
      await queue.acknowledge([1]);

      expect(await events.pending()).toEqual([]);
    });

    it('stays quiet about events once they are acknowledged', async () => {
      const { queue } = aQueue();

      await queue.send(SEND);
      await queue.acknowledge([1]);

      const heard: DownloadStreamFrame[] = [];

      queue.listen((frame) => heard.push(frame));
      await queue.check();

      expect(heard.every((frame) => frame.kind === 'queue')).toBe(true);
    });
  });

  describe('pacing', () => {
    it('asks every half a minute until somebody watches, then every two seconds', async () => {
      const { queue, waits, adapter } = aQueue({ sent: [aSentDownload()] });

      queue.start();

      expect(waits.at(-1)?.afterMs).toBe(30_000);

      queue.watch(true);

      expect(waits.at(-2)?.isCancelled).toBe(true);
      expect(waits.at(-1)?.afterMs).toBe(2000);

      await vi.waitFor(() => {
        expect(adapter.list).toHaveBeenCalled();
      });

      queue.watch(false);

      expect(waits.at(-1)?.afterMs).toBe(30_000);
    });

    it('asks again when the wait is over, and waits again after', async () => {
      const { queue, waits, adapter } = aQueue({ sent: [aSentDownload()] });

      queue.start();
      await queue.check();
      adapter.list.mockClear();

      const count = waits.length;

      waits.at(-1)?.run();

      await vi.waitFor(() => {
        expect(waits.length).toBe(count + 1);
      });
      expect(adapter.list).toHaveBeenCalled();
    });

    it('slows down when the last listener goes', () => {
      const { queue, waits } = aQueue();

      queue.start();

      const stop = queue.listen(() => undefined);

      queue.watch(true);
      stop();

      expect(waits.at(-1)?.afterMs).toBe(30_000);
    });

    it('stops asking when stopped', () => {
      const { queue, waits } = aQueue();

      queue.start();
      queue.stop();

      expect(waits.at(-1)?.isCancelled).toBe(true);

      queue.watch(true);

      expect(waits.filter((wait) => !wait.isCancelled)).toEqual([]);
    });
  });

  describe('clearing up after seeding', () => {
    const filed = (overrides = {}) =>
      aSentDownload({
        state: 'done',
        filedInto: '/media/Films/Dune (2021)',
        removesWhenDone: true,
        ...overrides,
      });

    const done = (overrides = {}) =>
      anItem({ state: 'done', progress: 1, doneBytes: 1000, ...overrides });

    it('removes a filed torrent and its files once it owes nothing', async () => {
      const adapter = anAdapter([done()]);
      const { queue, downloads } = aQueue({ sent: [filed()], adapter });

      await queue.check();

      expect(adapter.remove).toHaveBeenCalledWith(HASH, true);
      expect(await downloads.list()).toEqual([]);
    });

    it('leaves a filed torrent its client is checking again, which may yet fetch a piece', async () => {
      const adapter = anAdapter([done({ state: 'processing' })]);
      const { queue, downloads } = aQueue({ sent: [filed()], adapter });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
      expect(await downloads.list()).toHaveLength(1);
    });

    it('leaves one somebody paused while it was downloading where it is', async () => {
      const adapter = anAdapter([done()]);
      const { queue, downloads } = aQueue({ sent: [filed({ wasPaused: true })], adapter });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
      expect(await downloads.list()).toHaveLength(1);
    });

    it('remembers that a download was paused, once it is going again', async () => {
      const adapter = anAdapter([anItem({ state: 'paused' })]);
      const { queue, downloads } = aQueue({ sent: [aSentDownload()], adapter });

      await queue.check();

      expect((await downloads.find(aSentDownload().id))?.wasPaused).toBe(true);
    });

    it('keeps one that has not seeded for as long as it was asked to', async () => {
      const adapter = anAdapter([done({ seedingSeconds: 60 })]);
      const { queue, downloads } = aQueue({
        sent: [filed({ seedSeconds: 3600 })],
        adapter,
      });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
      expect(await downloads.list()).toHaveLength(1);
    });

    it('removes it once it has seeded for long enough', async () => {
      const adapter = anAdapter([done({ seedingSeconds: 3600 })]);
      const { queue } = aQueue({ sent: [filed({ seedSeconds: 3600 })], adapter });

      await queue.check();

      expect(adapter.remove).toHaveBeenCalledWith(HASH, true);
    });

    it('keeps one whose indexer Valence was told not to clear up after', async () => {
      const adapter = anAdapter([done()]);
      const { queue } = aQueue({ sent: [filed({ removesWhenDone: false })], adapter });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
    });

    it('follows its indexer as it is set now, rather than as it was when the torrent was sent', async () => {
      const indexer = {
        id: INDEXER_ID,
        name: 'Public Tracker',
        privacy: 'public' as const,
        removesWhenDone: null,
        seedSeconds: null,
        seedRatio: null,
      };
      const cleared = anAdapter([done()]);
      const kept = anAdapter([done()]);

      await aQueue({
        sent: [filed({ removesWhenDone: false, indexerId: INDEXER_ID })],
        adapter: cleared,
        indexers: [indexer],
      }).queue.check();
      await aQueue({
        sent: [filed({ removesWhenDone: true, indexerId: INDEXER_ID })],
        adapter: kept,
        indexers: [{ ...indexer, removesWhenDone: false }],
      }).queue.check();

      expect(cleared.remove).toHaveBeenCalledWith(HASH, true);
      expect(kept.remove).not.toHaveBeenCalled();
    });

    it('finds the indexer of a torrent that does not say which by its name, where no other has it', async () => {
      const jackett = {
        id: INDEXER_ID,
        name: 'Jackett',
        privacy: 'public' as const,
        removesWhenDone: null,
        seedSeconds: null,
        seedRatio: null,
      };
      const named = anAdapter([done()]);
      const ambiguous = anAdapter([done()]);

      await aQueue({
        sent: [filed({ removesWhenDone: false })],
        adapter: named,
        indexers: [jackett],
      }).queue.check();
      await aQueue({
        sent: [filed({ removesWhenDone: false })],
        adapter: ambiguous,
        indexers: [jackett, { ...jackett, id: crypto.randomUUID() }],
      }).queue.check();

      expect(named.remove).toHaveBeenCalledWith(HASH, true);
      expect(ambiguous.remove).not.toHaveBeenCalled();
    });

    it('goes by what was decided when it was sent where the indexers cannot be listed', async () => {
      const cleared = anAdapter([done()]);
      const kept = anAdapter([done()]);
      const failing = () => Promise.reject(new Error('The database is down'));

      await aQueue({ sent: [filed()], adapter: cleared, listIndexers: failing }).queue.check();

      const { queue } = aQueue({
        sent: [filed({ removesWhenDone: false })],
        adapter: kept,
        listIndexers: failing,
      });

      await queue.check();

      expect(cleared.remove).toHaveBeenCalledWith(HASH, true);
      expect(kept.remove).not.toHaveBeenCalled();
      expect((await queue.queue()).clients[0]).toMatchObject({ isReachable: true });
    });

    it('keeps one that has finished but has not been filed', async () => {
      const adapter = anAdapter([done()]);
      const { queue } = aQueue({ sent: [filed({ filedInto: null })], adapter });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
    });

    it('removes one nothing needs any more as it would a filed one', async () => {
      const adapter = anAdapter([done()]);
      const { queue, downloads } = aQueue({
        sent: [filed({ filedInto: null, isUnneeded: true })],
        adapter,
      });

      await queue.check();

      expect(adapter.remove).toHaveBeenCalledWith(HASH, true);
      expect(await downloads.list()).toEqual([]);
    });

    it('keeps one nothing needed once somebody starts importing it', async () => {
      const adapter = anAdapter([done()]);
      const { queue, downloads } = aQueue({
        sent: [filed({ filedInto: null, isUnneeded: true })],
        adapter,
      });

      adapter.list.mockImplementation(async () => {
        await downloads.update(aSentDownload().id, { isUnneeded: false, libraryId: 'series' });

        return [done()];
      });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
    });

    it('keeps one nothing needs from a tracker Valence was told not to clear up after', async () => {
      const adapter = anAdapter([done()]);
      const { queue } = aQueue({
        sent: [filed({ filedInto: null, isUnneeded: true, removesWhenDone: false })],
        adapter,
      });

      await queue.check();

      expect(adapter.remove).not.toHaveBeenCalled();
    });

    it('says so, so the library knows the disk is free again', async () => {
      const { queue, events } = aQueue({ sent: [filed()], adapter: anAdapter([done()]) });

      await queue.check();

      expect(await events.pending()).toMatchObject([
        { kind: 'sweptUp', title: 'Dune', clientName: 'qBittorrent' },
      ]);
    });

    it('keeps it where the client would not take it out', async () => {
      const adapter = anAdapter([done()]);

      adapter.remove.mockRejectedValue(new Error('no'));

      const { queue, downloads } = aQueue({ sent: [filed()], adapter });

      await queue.check();

      expect(await downloads.list()).toHaveLength(1);
    });
  });

  describe('a download client a plugin provides', () => {
    const FROM_A_PLUGIN = aDownloadClient({
      name: 'Example files',
      kind: 'plugin',
      url: '',
      plugin: { id: 'example-files', clientId: 'files', protocol: 'torrent' },
    });

    it('takes a release of the protocol the plugin said it takes', async () => {
      const { queue } = aQueue({ clients: [FROM_A_PLUGIN] });

      expect(await queue.send(SEND)).toMatchObject({
        clientName: 'Example files',
        canPause: false,
      });
      expect(await queue.send({ ...SEND, protocol: 'usenet' })).toMatchObject({
        refused: { code: 'requests.downloads.noUsenetClient' },
      });
    });

    it('shows whether a download is still at the service or being copied here', async () => {
      const adapter = anAdapter([anItem({ phase: 'local' })]);
      const { queue } = aQueue({
        clients: [FROM_A_PLUGIN],
        sent: [aSentDownload({ clientId: FROM_A_PLUGIN.id })],
        adapter,
      });

      await queue.check();

      expect((await queue.queue()).downloads).toMatchObject([{ phase: 'local', canPause: false }]);
    });

    it('clears a filed one away at once, whatever its indexer asked to be given back', async () => {
      const adapter = anAdapter([anItem({ state: 'done', progress: 1, doneBytes: 1000 })]);
      const { queue, downloads } = aQueue({
        clients: [FROM_A_PLUGIN],
        sent: [
          aSentDownload({
            clientId: FROM_A_PLUGIN.id,
            state: 'done',
            filedInto: '/media/Films/Dune (2021)',
            removesWhenDone: false,
            seedSeconds: 3600,
          }),
        ],
        adapter,
      });

      await queue.check();

      expect(adapter.remove).toHaveBeenCalledWith(HASH, true);
      expect(await downloads.list()).toEqual([]);
    });
  });
});
