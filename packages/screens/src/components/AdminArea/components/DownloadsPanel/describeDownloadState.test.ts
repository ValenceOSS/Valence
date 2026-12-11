import { sayVerbatim } from '@ValenceI18n/sayVerbatim';
import { describe, expect, it } from 'vitest';
import { describeDownloadState } from './describeDownloadState';
import type { QueuedDownload } from '@ValenceContracts/schemas/DownloadQueue';

const A_DOWNLOAD: QueuedDownload = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  clientId: '0f8fad5b-d9cb-469f-a165-70867728950e',
  clientName: 'qBittorrent',
  protocol: 'torrent',
  libraryKind: 'movies',
  title: 'Dune',
  indexerName: null,
  state: 'queued',
  phase: null,
  sharerQueue: null,
  canPause: true,
  problem: null,
  problemCode: null,
  progress: 0,
  sizeBytes: null,
  doneBytes: null,
  downloadBytesPerSecond: null,
  uploadBytesPerSecond: null,
  secondsLeft: null,
  seeds: null,
  peers: null,
  sentAt: '2026-09-19T00:00:00.000Z',
  finishedAt: null,
  filedInto: null,
  filingProblem: null,
  filingProblemCode: null,
  isForRequest: false,
  filing: null,
  filingProgress: null,
  wasPaused: false,
};

describe('describeDownloadState', () => {
  it.each([
    ['queued', 'Download queued', 'waiting'],
    ['downloading', 'Downloading', 'busy'],
    ['paused', 'Paused', 'quiet'],
    ['done', 'Done', 'success'],
  ] as const)('says a %s download is %s', (state, label, tone) => {
    expect(describeDownloadState({ ...A_DOWNLOAD, state })).toEqual({ label, tone, detail: null });
  });

  it('says a queued Soulseek download waits on the person sharing it, and where in their queue', () => {
    const queued: QueuedDownload = { ...A_DOWNLOAD, state: 'queued', problem: null };

    expect(describeDownloadState({ ...queued, sharerQueue: { place: null } }).detail).toBe(
      'The person sharing it is sending to others first, so it waits its turn.',
    );
    expect(describeDownloadState({ ...queued, sharerQueue: { place: 3 } }).detail).toBe(
      'The person sharing it is sending to others first. It’s number 3 in their queue.',
    );
    expect(describeDownloadState(queued).detail).toBeNull();
  });

  it('says why a download stalled, or what stalling means for its kind', () => {
    expect(describeDownloadState({ ...A_DOWNLOAD, state: 'stalled' }).detail).toBe(
      'No peers are sending it.',
    );
    expect(
      describeDownloadState({ ...A_DOWNLOAD, state: 'stalled', protocol: 'usenet' }).detail,
    ).toBe('No data is being received.');
    expect(
      describeDownloadState({
        ...A_DOWNLOAD,
        state: 'stalled',
        problem: sayVerbatim('Tracker gone'),
        problemCode: null,
      }).detail,
    ).toBe('Tracker gone');
  });

  it('says a magnet is fetching its metadata, and warns when nobody is sharing it', () => {
    expect(describeDownloadState({ ...A_DOWNLOAD, state: 'metadata', seeds: 3 })).toEqual({
      label: 'Fetching metadata',
      tone: 'busy',
      detail: 'Fetching the file list.',
    });
    expect(describeDownloadState({ ...A_DOWNLOAD, state: 'metadata', seeds: 0 })).toEqual({
      label: 'Fetching metadata',
      tone: 'warning',
      detail: 'No seeders yet.',
    });
  });

  it('says what finishing means for each kind', () => {
    expect(describeDownloadState({ ...A_DOWNLOAD, state: 'processing' }).detail).toBe('Checking.');
    expect(
      describeDownloadState({ ...A_DOWNLOAD, state: 'processing', protocol: 'usenet' }).detail,
    ).toBe('Checking and unpacking.');
  });

  it('says why a download failed, or that it did', () => {
    expect(
      describeDownloadState({
        ...A_DOWNLOAD,
        state: 'failed',
        problem: sayVerbatim('Out of retention'),
        problemCode: null,
      }),
    ).toEqual({
      label: 'Failed',
      tone: 'danger',
      detail: 'Out of retention',
      help: null,
    });
    expect(describeDownloadState({ ...A_DOWNLOAD, state: 'failed' }).detail).toBe('It failed.');
  });

  it('says where a finished download was filed, or why it could not be', () => {
    expect(
      describeDownloadState({
        ...A_DOWNLOAD,
        state: 'done',
        filedInto: '/media/Films/The Matrix (1999)',
      }),
    ).toEqual({
      label: 'Done',
      tone: 'success',
      detail: 'Imported into /media/Films/The Matrix (1999).',
    });
    expect(
      describeDownloadState({
        ...A_DOWNLOAD,
        state: 'done',
        filingProblem: sayVerbatim('qBittorrent hasn’t reported where it saved the download'),
        filingProblemCode: null,
        isForRequest: false,
        filing: null,
        filingProgress: null,
        wasPaused: false,
      }),
    ).toEqual({
      label: 'Not imported',
      tone: 'warning',
      detail: 'qBittorrent hasn’t reported where it saved the download',
      help: null,
    });
    expect(
      describeDownloadState({
        ...A_DOWNLOAD,
        state: 'done',
        filingProblem: sayVerbatim('The requests service may not write to /media/Films.'),
        filingProblemCode: 'MayNotWriteToLibrary',
      }).help,
    ).toBe('https://docs.getvalence.app/install/requesting#it-may-not-write-to-a-folder');
  });

  it('says a finished download is being imported, or in line to be, whatever its last try said', () => {
    expect(describeDownloadState({ ...A_DOWNLOAD, state: 'done', filing: 'importing' })).toEqual({
      label: 'Importing',
      tone: 'busy',
      detail: 'Checking its files before importing.',
    });

    const placing = {
      name: 'Dune (2021).mkv',
      into: '/media/Films/Dune (2021)',
      doneBytes: 3,
      totalBytes: 10,
    };

    expect(
      ['copying', 'moving', 'linking'].map(
        (how) =>
          describeDownloadState({
            ...A_DOWNLOAD,
            state: 'done',
            filing: 'importing',
            filingProgress: {
              ...placing,
              how: how === 'copying' ? 'copying' : how === 'moving' ? 'moving' : 'linking',
            },
          }).detail,
      ),
    ).toEqual([
      'Copying Dune (2021).mkv into /media/Films/Dune (2021).',
      'Moving Dune (2021).mkv into /media/Films/Dune (2021).',
      'Linking Dune (2021).mkv into /media/Films/Dune (2021).',
    ]);
    expect(describeDownloadState({ ...A_DOWNLOAD, state: 'done', filing: 'waiting' })).toEqual({
      label: 'Import queued',
      tone: 'waiting',
      detail: 'Waiting its turn to import.',
    });
    expect(
      describeDownloadState({
        ...A_DOWNLOAD,
        state: 'done',
        filing: 'waiting',
        filingProblem: sayVerbatim('The requests service may not write to /media/Films.'),
        filingProblemCode: 'MayNotWriteToLibrary',
      }),
    ).toEqual({
      label: 'Import queued',
      tone: 'waiting',
      detail: 'Waiting its turn to import.',
    });
  });

  it('says a plugin’s download is on its service, then copying here', () => {
    const onPlugin = { ...A_DOWNLOAD, clientName: 'Example files', canPause: false };

    expect(
      describeDownloadState({ ...onPlugin, state: 'downloading', phase: 'remote' }),
    ).toMatchObject({
      label: 'Downloading',
      detail: 'On Example files',
    });
    expect(describeDownloadState({ ...onPlugin, state: 'queued', phase: 'local' })).toMatchObject({
      detail: 'Waiting to be copied from Example files',
    });
    expect(
      describeDownloadState({ ...onPlugin, state: 'downloading', phase: 'local' }),
    ).toMatchObject({
      label: 'Copying',
      detail: 'From Example files into the download folder',
    });
  });

  it('says nothing more of a download no plugin fetches', () => {
    expect(describeDownloadState({ ...A_DOWNLOAD, state: 'downloading' }).detail).toBeNull();
  });
});
