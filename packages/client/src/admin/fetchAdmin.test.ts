import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { RealtimeEvent, RealtimeTopic } from '@ValenceContracts/schemas/Realtime';
import type { RealtimeClient } from '@ValenceClient/realtime/createRealtimeClient';
import {
  fetchAdminOverview,
  fetchMonitor,
  watchMonitor,
  watchJobs,
  messageSession,
  saveCatalogueKey,
  saveControlsConnectedApps,
  saveOnScreenFinding,
  savePlaysEpisodesGapless,
  saveUsesKeyframeThumbnails,
  saveTelemetryEnabled,
  fetchActiveSessions,
  stopSession,
  pauseSession,
  resumeSession,
  fetchJobDefinitions,
  runJob,
  fetchJobSchedules,
  addJobTrigger,
  removeJobTrigger,
  fetchRunningScans,
  searchCatalogue,
  cancelJob,
  setQueueConcurrency,
  setQueuePaused,
  runQueuedJobNow,
  saveHardwareAccel,
  savePreviewQuality,
  saveRoundness,
  saveKeepsDownloadsForDays,
  saveHiddenAlerts,
  saveTrustedOrigins,
  watchActiveSessions,
  measureStorage,
  saveSplashscreen,
  removeSplashscreen,
  fetchJobHistory,
} from './fetchAdmin';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { Monitor } from './fetchAdmin';
import type { PlaybackPlan, Reason } from '@ValenceContracts/schemas/PlaybackPlan';

type Answer = { ok: boolean; status: number; json: () => Promise<JsonValue> };

type FetchLike = (input: string, init?: RequestInit) => Promise<Answer>;

const fetchMock = vi.fn<FetchLike>();

const OVERVIEW = {
  users: [
    {
      id: 'abc',
      name: 'Marques',
      email: 'marques@valence.local',
      role: 'admin',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  settings: {
    hasCatalogueKey: true,
    hasAudioDbKey: false,
    hasOmdbKey: false,
    hasFanartKey: false,
    trustedOrigins: ['http://localhost:5173'],
    configuredOrigins: [],
    cookieSecure: false,
    hardwareAccel: '',
    spreadAcrossDevices: false,
    hardwareDevices: [],
    whenDevicesFull: 'software' as const,
    previewQuality: 'high',
    usesKeyframeThumbnails: false,
    showsProfilesBeforeSignIn: false,
    fetchesCatalogueTrailers: false,
    playsCatalogueTrailers: false,
    usesShortSegments: true,
    playsEpisodesGapless: true,
    fetchesMusicDetails: false,
    requestReleaseTypes: ['album'],
    controlsConnectedApps: false,
    findsFaces: false,
    findsSongs: false,
    certificationRegion: 'GB',
    keepsDownloadsForDays: 14,
    hiddenAlerts: ['memory'],
    telemetryEnabled: true,
    usesPushRelay: false,
    isTelemetryOffByEnvironment: false,
  },
  transcoder: {
    isReachable: true,
    address: 'unix:/tmp/valence-transcoder.sock',
    ffmpegVersion: '9.0',
    ffmpegSupported: true,
    hardwareAccels: ['videotoolbox'],
    concurrentRenders: 2,
    toneMapping: 'unavailable' as const,
    hardwareToneMaps: [],
    unreadableLibraries: [{ name: 'Music', path: '/music' }],
    chains: [
      { accel: 'videotoolbox', shape: 'preview', bitDepth: 8, works: true, reason: null },
      {
        accel: 'videotoolbox',
        shape: 'sheet',
        bitDepth: 10,
        works: false,
        reason: 'Impossible to convert between the formats',
      },
    ],
  },
  hardware: null,
  library: { itemCount: 15, libraryCount: 2, bytes: 0 },
  artwork: null,
  bookPages: null,
  jobs: { stalled: [] },
  playback: { stoppedLastDay: 2 },
};

const MONITOR: Monitor = {
  resources: {
    atMs: 1,
    systemCpuPercent: 12,
    systemMemoryUsedBytes: 8,
    systemMemoryTotalBytes: 16,
    cpuCount: 10,
    cpuPercents: [],
    cpuSpeedsMhz: [],
    serviceCpuPercent: 3,
    serviceMemoryBytes: 4,
    children: [{ pid: 42, cpuPercent: 90, memoryBytes: 100 }],
    deploymentMemory: null,
    apiMemoryBytes: null,
    requestsMemoryBytes: null,
    deploymentCpuPercent: null,
    apiCpuPercent: null,
    requestsCpuPercent: null,
    loadAverage: 1.5,
    disks: [],
    drives: [],
    graphics: null,
    network: null,
    streamedBytesPerSecond: null,
    graphicsNotes: [],
    artefacts: null,
  },
  queue: { concurrency: 2, paused: false, queued: 1, running: 1, jobs: [] },
  sessions: 0,
  logs: [{ atMs: 1, level: 'info', source: 'transcoder', message: 'Started' }],
  cache: null,
};

/**
 * The body of the last request, as it was sent.
 */
const sentBody = (): JsonValue => {
  const body = fetchMock.mock.calls.at(-1)?.[1]?.body;

  return JsonValueSchema.parse(JSON.parse(typeof body === 'string' ? body : 'null'));
};

const answerWith = (body: JsonValue, ok = true) => {
  fetchMock.mockResolvedValue({
    ok,
    status: ok ? 200 : 403,
    json: () => Promise.resolve(body),
  });
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchAdminOverview', () => {
  it('reads the state of the server', async () => {
    answerWith(OVERVIEW);

    await expect(fetchAdminOverview()).resolves.toEqual(OVERVIEW);
  });

  it('says which answer it got when the server refuses', async () => {
    answerWith({}, false);

    await expect(fetchAdminOverview()).rejects.toThrow('answered');
  });

  it('says so when the server cannot be reached at all', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(fetchAdminOverview()).rejects.toThrow('offline');
  });

  it('refuses an answer it does not understand rather than reading past it', async () => {
    answerWith({ ...OVERVIEW, transcoder: { isReachable: 'yes' } });

    await expect(fetchAdminOverview()).rejects.toThrow();
  });
});

describe('fetchMonitor', () => {
  it('takes one reading, so the page does not open empty', async () => {
    answerWith(MONITOR);

    await expect(fetchMonitor()).resolves.toEqual(MONITOR);
  });

  it('takes what the deployment is using, and the ceiling it is held to', async () => {
    answerWith({
      ...MONITOR,
      resources: {
        ...MONITOR.resources,
        deploymentMemory: { usedBytes: 900, limitBytes: 4096 },
      },
    });

    const reading = await fetchMonitor();

    expect(reading.resources.deploymentMemory).toEqual({ usedBytes: 900, limitBytes: 4096 });
  });

  it('reads a service too old to report the deployment as not reporting it', async () => {
    const older = { ...MONITOR, resources: { ...MONITOR.resources } };

    Reflect.deleteProperty(older.resources, 'deploymentMemory');
    answerWith(older);

    await expect(fetchMonitor()).resolves.toEqual(MONITOR);
  });

  it('says so when the answer is not the shape it was promised', async () => {
    answerWith({}, false);

    await expect(fetchMonitor()).rejects.toThrow();
  });

  it('says so when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(fetchMonitor()).rejects.toThrow();
  });
});

describe('saveCatalogueKey', () => {
  it('saves the key an operator owns', async () => {
    answerWith({});

    await saveCatalogueKey('a-key');

    expect(sentBody()).toEqual({ catalogueApiKey: 'a-key' });
  });

  it('reports failure rather than pretending it saved', async () => {
    answerWith({}, false);

    await expect(saveCatalogueKey('a-key')).resolves.toBe(false);
  });

  it('reports failure when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(saveCatalogueKey('a-key')).resolves.toBe(false);
  });
});

describe('saveControlsConnectedApps', () => {
  it('saves whether Valence controls the connected apps', async () => {
    answerWith({});

    await expect(saveControlsConnectedApps(true)).resolves.toBe(true);
    expect(sentBody()).toEqual({ controlsConnectedApps: true });
  });

  it('reports failure rather than pretending it saved', async () => {
    answerWith({}, false);

    await expect(saveControlsConnectedApps(false)).resolves.toBe(false);
  });
});

describe('saveOnScreenFinding', () => {
  it('saves only what it is asked to change', async () => {
    answerWith({});

    await expect(saveOnScreenFinding({ findsSongs: true })).resolves.toBe(true);
    expect(sentBody()).toEqual({ findsSongs: true });
  });

  it('reports failure rather than pretending it saved', async () => {
    answerWith({}, false);

    await expect(saveOnScreenFinding({ findsFaces: false })).resolves.toBe(false);
  });
});

describe('saveUsesKeyframeThumbnails', () => {
  it('saves whether thumbnails are made from keyframes alone', async () => {
    answerWith({});

    await expect(saveUsesKeyframeThumbnails(true)).resolves.toBe(true);
    expect(sentBody()).toEqual({ usesKeyframeThumbnails: true });
  });

  it('reports failure rather than pretending it saved', async () => {
    answerWith({}, false);

    await expect(saveUsesKeyframeThumbnails(false)).resolves.toBe(false);
  });
});

describe('savePlaysEpisodesGapless', () => {
  it('saves whether episodes follow on with no gap', async () => {
    answerWith({});

    await expect(savePlaysEpisodesGapless(false)).resolves.toBe(true);
    expect(sentBody()).toEqual({ playsEpisodesGapless: false });
  });

  it('reports failure rather than pretending it saved', async () => {
    answerWith({}, false);

    await expect(savePlaysEpisodesGapless(true)).resolves.toBe(false);
  });
});

describe('saveTelemetryEnabled', () => {
  it('saves whether the server sends its anonymous report', async () => {
    answerWith({});

    await expect(saveTelemetryEnabled(false)).resolves.toBe(true);
    expect(sentBody()).toEqual({ telemetryEnabled: false });
  });

  it('reports failure rather than pretending it saved', async () => {
    answerWith({}, false);

    await expect(saveTelemetryEnabled(true)).resolves.toBe(false);
  });
});

describe('fetchActiveSessions', () => {
  const reason: Reason = {
    code: 'ClientSupportsSource',
    detail: verbatimMessage('Client declares support'),
  };
  const plan: PlaybackPlan = {
    mediaId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    container: { kind: 'passthrough', reason },
    video: { kind: 'passthrough', reason },
    audio: { kind: 'passthrough', streamIndex: 1, reason },
    subtitles: { kind: 'none', reason },
  };

  const SESSION = {
    clientId: 'tab-1',
    profileId: 'profile-1',
    profileName: 'Dan',
    deviceLabel: 'Living room TV',
    connectedAt: 1000,
    playback: {
      mediaId: 'media-1',
      mediaTitle: 'Arrival',
      hasPoster: true,
      hasBackdrop: true,
      mode: 'direct' as const,
      plan,
      reuse: null,
      isPlaying: true,
      pausedByAdmin: false,
      startedAt: 1500,
      health: null,
    },
  };

  it('reads every tab that has the app open, with nothing the server does not say', async () => {
    answerWith([SESSION]);

    await expect(fetchActiveSessions()).resolves.toEqual([
      {
        ...SESSION,
        playback: {
          ...SESSION.playback,
          seriesTitle: null,
          seasonNumber: null,
          episodeNumber: null,
          hardware: null,
        },
        listening: null,
        bookListening: null,
        reading: null,
        controlledFrom: null,
        remoteFor: null,
        isGuest: false,
        guestOf: null,
        fromServer: null,
        accountId: null,
        clientKind: 'browser',
        device: null,
        client: null,
        identity: null,
        userAgent: null,
        streams: null,
      },
    ]);
  });

  it('reads the device a tab runs on apart from what it reaches Valence through', async () => {
    answerWith([
      {
        ...SESSION,
        device: verbatimMessage('iPhone 17 Pro Max'),
        client: verbatimMessage('Valence for iOS'),
        identity: { app: 'phone', system: 'ios', form: 'phone', model: 'iPhone 17 Pro Max' },
      },
    ]);

    const [read] = await fetchActiveSessions();

    expect(read).toMatchObject({
      device: verbatimMessage('iPhone 17 Pro Max'),
      client: verbatimMessage('Valence for iOS'),
      identity: { app: 'phone', system: 'ios', form: 'phone', model: 'iPhone 17 Pro Max' },
    });
  });

  it('reads a tab whose device a newer server describes in words this one does not know', async () => {
    answerWith([{ ...SESSION, identity: { app: 'hologram', system: 'marsOs' } }]);

    const [read] = await fetchActiveSessions();

    expect(read?.identity).toMatchObject({ app: 'browser', system: null });
  });

  it('turns how long ago a player measured its stream into a time on this device', async () => {
    const health = {
      positionSeconds: 600,
      durationSeconds: 7200,
      bufferedAheadSeconds: 30,
      presentedWidth: 1920,
      presentedHeight: 1080,
    };

    answerWith([
      { ...SESSION, playback: { ...SESSION.playback, health: { ...health, ageMs: 4000 } } },
    ]);

    const [read] = await fetchActiveSessions(() => 50_000);

    expect(read?.playback?.health?.reportedAtMs).toBe(46_000);
  });

  it('leaves a measurement untimed where an older server does not say how old it is', async () => {
    const health = {
      positionSeconds: 600,
      durationSeconds: 7200,
      bufferedAheadSeconds: 30,
      presentedWidth: 1920,
      presentedHeight: 1080,
    };

    answerWith([{ ...SESSION, playback: { ...SESSION.playback, health } }]);

    const [read] = await fetchActiveSessions(() => 50_000);

    expect(read?.playback?.health?.reportedAtMs).toBeUndefined();
  });

  it('takes a session from a server that says nothing of its kind for a browser', async () => {
    answerWith([SESSION]);

    const [read] = await fetchActiveSessions();

    expect(read?.clientKind).toBe('browser');
  });

  it('keeps the kind a server does say, so a phone is not drawn as a laptop', async () => {
    answerWith([{ ...SESSION, clientKind: 'phone' }]);

    const [read] = await fetchActiveSessions();

    expect(read?.clientKind).toBe('phone');
  });

  it('reads whose account a tab belongs to, which is what groups it under one person', async () => {
    answerWith([{ ...SESSION, accountId: 'account-1' }]);

    const [session] = await fetchActiveSessions();

    expect(session?.accountId).toBe('account-1');
  });

  it('reads a tab as nobody\u2019s where an older server says nothing about the account', async () => {
    answerWith([SESSION]);

    const [session] = await fetchActiveSessions();

    expect(session?.accountId).toBeNull();
  });

  it('reads a tab as somebody\u2019s guest where the server says whose link it came in on', async () => {
    answerWith([{ ...SESSION, isGuest: true, guestOf: 'Dan', profileId: null, profileName: null }]);

    const [session] = await fetchActiveSessions();

    expect(session?.isGuest).toBe(true);
    expect(session?.guestOf).toBe('Dan');
  });

  it('reads a tab as nobody\u2019s guest where an older server says nothing about guests', async () => {
    answerWith([SESSION]);

    const [session] = await fetchActiveSessions();

    expect(session?.isGuest).toBe(false);
  });

  it('reads what the server found already made for a session', async () => {
    answerWith([
      { ...SESSION, playback: { ...SESSION.playback, mode: 'transcode', reuse: 'shared' } },
    ]);

    await expect(fetchActiveSessions()).resolves.toMatchObject([{ playback: { reuse: 'shared' } }]);
  });

  it('reads a server that has not learned to say what it reused as having reused nothing', async () => {
    answerWith([
      {
        ...SESSION,
        playback: {
          mediaId: 'media-1',
          mediaTitle: 'Arrival',
          hasPoster: true,
          hasBackdrop: true,
          mode: 'direct',
          plan,
          isPlaying: true,
          pausedByAdmin: false,
          startedAt: 1500,
          health: null,
        },
      },
    ]);

    await expect(fetchActiveSessions()).resolves.toMatchObject([{ playback: { reuse: null } }]);
  });

  it('reads the graphics device a stream was placed on, and none from an older server', async () => {
    const hardware = { deviceId: 'pci:0', deviceName: 'RTX 5080', accel: 'nvenc' };

    answerWith([
      { ...SESSION, playback: { ...SESSION.playback, mode: 'transcode', hardware } },
      { ...SESSION, clientId: 'tab-2' },
    ]);

    await expect(fetchActiveSessions()).resolves.toMatchObject([
      { playback: { hardware } },
      { playback: { hardware: null } },
    ]);
  });

  it('says so when the answer is not the shape it was promised', async () => {
    answerWith([], false);

    await expect(fetchActiveSessions()).rejects.toThrow();
  });

  it('says so when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(fetchActiveSessions()).rejects.toThrow();
  });
});

describe('stopSession', () => {
  it('stops the stream an admin picked', async () => {
    answerWith({});

    await expect(stopSession('tab-1')).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/sessions/tab-1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('reports failure rather than pretending it stopped', async () => {
    answerWith({}, false);

    await expect(stopSession('tab-1')).resolves.toBe(false);
  });

  it('reports failure when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(stopSession('tab-1')).resolves.toBe(false);
  });
});

describe('pauseSession', () => {
  it('pauses the stream an admin picked', async () => {
    answerWith({});

    await expect(pauseSession('tab-1')).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/sessions/tab-1/pause',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('reports failure rather than pretending it paused', async () => {
    answerWith({}, false);

    await expect(pauseSession('tab-1')).resolves.toBe(false);
  });
});

describe('resumeSession', () => {
  it('resumes a stream this admin paused', async () => {
    answerWith({});

    await expect(resumeSession('tab-1')).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/sessions/tab-1/resume',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('reports failure rather than pretending it resumed', async () => {
    answerWith({}, false);

    await expect(resumeSession('tab-1')).resolves.toBe(false);
  });
});

describe('fetchJobDefinitions', () => {
  const DEFINITIONS = [
    {
      kind: 'library.scan',
      label: verbatimMessage('Scan for changes'),
      description: verbatimMessage('Finds new, changed and removed files.'),
      needsLibrary: true,
      destructive: false,
      takesParts: false,
      group: 'library',
      runsByHand: true,
      schedulable: true,
    },
    {
      kind: 'library.reset',
      label: verbatimMessage('Reset and rebuild'),
      description: verbatimMessage(
        'Deletes everything in the library, then scans it from nothing.',
      ),
      needsLibrary: true,
      destructive: true,
      takesParts: false,
      group: 'reset',
      runsByHand: true,
      schedulable: false,
    },
  ];

  it('reads every job an admin can start', async () => {
    answerWith({ definitions: DEFINITIONS });

    await expect(fetchJobDefinitions()).resolves.toEqual(DEFINITIONS);
  });

  it('says so when the answer is not the shape it was promised', async () => {
    answerWith({}, false);

    await expect(fetchJobDefinitions()).rejects.toThrow();
  });

  it('says so when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(fetchJobDefinitions()).rejects.toThrow();
  });
});

describe('runJob', () => {
  it('starts the job an admin picked, against the library they chose', async () => {
    answerWith({ jobId: 'job-1', state: 'queued' });

    await expect(runJob('library.scan', 'lib-1', true)).resolves.toEqual({
      jobId: 'job-1',
      state: 'queued',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/jobs/library.scan/run',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(sentBody()).toEqual({ libraryId: 'lib-1', force: true });
  });

  it('leaves force out of the body when the caller does not pass one', async () => {
    answerWith({ jobId: 'job-1', state: 'queued' });

    await runJob('library.regeneratePreviews', 'lib-1');

    expect(sentBody()).toEqual({ libraryId: 'lib-1' });
  });

  it('says which parts to clear for the job that clears them', async () => {
    answerWith({ jobId: 'job-1', state: 'queued' });

    await runJob('library.clearParts', 'lib-1', undefined, ['cast', 'artwork']);

    expect(sentBody()).toEqual({ libraryId: 'lib-1', parts: ['cast', 'artwork'] });
  });

  it('leaves libraryId out of the body for a job that does not need one', async () => {
    answerWith({ jobId: 'job-1', state: 'queued' });

    await runJob('server.cleanupImageCache');

    expect(sentBody()).toEqual({});
  });

  it('reports nothing when the server refuses', async () => {
    answerWith({}, false);

    await expect(runJob('library.scan', 'lib-1')).resolves.toBeNull();
  });

  it('reports nothing when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(runJob('library.scan', 'lib-1')).resolves.toBeNull();
  });
});

describe('fetchJobSchedules', () => {
  const SCHEDULES = [
    {
      kind: 'library.scan',
      triggers: [
        { id: 'trigger-1', trigger: { kind: 'everyHours', hours: 6 } },
        { id: 'trigger-2', trigger: { kind: 'startup' } },
      ],
    },
    { kind: 'library.reset', triggers: [] },
  ];

  it('reads what makes each job run on its own, and which clock it keeps', async () => {
    answerWith({ schedules: SCHEDULES, timezone: 'Europe/London' });

    await expect(fetchJobSchedules()).resolves.toEqual({
      schedules: SCHEDULES,
      timezone: 'Europe/London',
    });
  });

  it('reports no zone rather than a guessed one, where a server does not say', async () => {
    answerWith({ schedules: SCHEDULES });

    await expect(fetchJobSchedules()).resolves.toEqual({
      schedules: SCHEDULES,
      timezone: null,
    });
  });

  it('says so when the server refuses, rather than answering with nothing', async () => {
    answerWith({}, false);

    await expect(fetchJobSchedules()).rejects.toThrow();
  });

  it('says so when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(fetchJobSchedules()).rejects.toThrow();
  });
});

describe('addJobTrigger', () => {
  it('adds a trigger to the job an admin picked', async () => {
    answerWith({ id: 'trigger-1', trigger: { kind: 'daily', hour: 3, minute: 0 } });

    await expect(
      addJobTrigger('library.scan', { kind: 'daily', hour: 3, minute: 0 }),
    ).resolves.toEqual({ id: 'trigger-1', trigger: { kind: 'daily', hour: 3, minute: 0 } });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/jobs/library.scan/triggers',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(sentBody()).toEqual({ trigger: { kind: 'daily', hour: 3, minute: 0 } });
  });

  it('reports nothing rather than pretending it saved', async () => {
    answerWith({}, false);

    await expect(addJobTrigger('library.scan', { kind: 'startup' })).resolves.toBeNull();
  });

  it('reports nothing when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(addJobTrigger('library.scan', { kind: 'startup' })).resolves.toBeNull();
  });
});

describe('removeJobTrigger', () => {
  it('removes the trigger by its id', async () => {
    answerWith({});

    await expect(removeJobTrigger('library.scan', 'trigger-1')).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/jobs/library.scan/triggers/trigger-1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('reports failure rather than pretending it removed', async () => {
    answerWith({}, false);

    await expect(removeJobTrigger('library.scan', 'trigger-1')).resolves.toBe(false);
  });

  it('reports failure when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(removeJobTrigger('library.scan', 'trigger-1')).resolves.toBe(false);
  });
});

describe('watchMonitor', () => {
  const createFakeClient = () => {
    const listeners = new Map<RealtimeTopic, (event: RealtimeEvent) => void>();

    const client: RealtimeClient = {
      start: () => {},
      stop: () => {},
      restart: () => {},
      subscribe: (topic, listen) => {
        listeners.set(topic, listen);

        return () => {
          listeners.delete(topic);
        };
      },
      identify: () => {},
      onResumed: () => () => {},
      isLive: () => true,
      connectionId: () => null,
      sendParty: () => {},
      askClock: () => {},
      onClockTell: () => () => {},
      onRefused: () => () => {},
      onNeedsPassword: () => () => {},
    };

    return {
      client,
      watching: () => [...listeners.keys()],
      arrive: (payload: JsonValue) => {
        listeners.get('monitor')?.({
          kind: 'event',
          topic: 'monitor',
          atMs: 1,
          folded: 0,
          payload,
        });
      },
    };
  };

  it('listens on the one connection rather than opening a stream of its own', () => {
    const fake = createFakeClient();

    watchMonitor(vi.fn(), fake.client);

    expect(fake.watching()).toStrictEqual(['monitor']);
  });

  it('reports every reading', () => {
    const fake = createFakeClient();
    const onReading = vi.fn();

    watchMonitor(onReading, fake.client);
    fake.arrive(JsonValueSchema.parse(JSON.parse(JSON.stringify(MONITOR))));

    expect(onReading).toHaveBeenCalledWith(MONITOR);
  });

  it('ignores a reading it cannot read, rather than throwing', () => {
    const fake = createFakeClient();
    const onReading = vi.fn();

    watchMonitor(onReading, fake.client);
    fake.arrive({ queue: 'busy' });

    expect(onReading).not.toHaveBeenCalled();
  });

  it('stops watching when it is told to', () => {
    const fake = createFakeClient();

    const stop = watchMonitor(vi.fn(), fake.client);

    stop();

    expect(fake.watching()).toStrictEqual([]);
  });
});

describe('watchJobs', () => {
  const createFakeClient = () => {
    const listeners = new Map<RealtimeTopic, (event: RealtimeEvent) => void>();

    const client: RealtimeClient = {
      start: () => {},
      stop: () => {},
      restart: () => {},
      subscribe: (topic, listen) => {
        listeners.set(topic, listen);

        return () => {
          listeners.delete(topic);
        };
      },
      identify: () => {},
      onResumed: () => () => {},
      isLive: () => true,
      connectionId: () => null,
      sendParty: () => {},
      askClock: () => {},
      onClockTell: () => () => {},
      onRefused: () => () => {},
      onNeedsPassword: () => () => {},
    };

    return {
      client,
      watching: () => [...listeners.keys()],
      arrive: (payload: JsonValue) => {
        listeners.get('jobs')?.({ kind: 'event', topic: 'jobs', atMs: 1, folded: 0, payload });
      },
    };
  };

  it('listens on the one connection rather than opening a stream of its own', () => {
    const fake = createFakeClient();

    watchJobs(vi.fn(), fake.client);

    expect(fake.watching()).toStrictEqual(['jobs']);
  });

  it('reports a job starting', () => {
    const fake = createFakeClient();
    const onEvent = vi.fn();

    watchJobs(onEvent, fake.client);
    fake.arrive({
      event: 'started',
      kind: 'library.regeneratePreviews',
      jobId: 'job-1',
      subject: 'films',
    });

    expect(onEvent).toHaveBeenCalledWith({
      event: 'started',
      kind: 'library.regeneratePreviews',
      jobId: 'job-1',
      subject: 'films',
    });
  });

  it('reports a job finishing', () => {
    const fake = createFakeClient();
    const onEvent = vi.fn();

    watchJobs(onEvent, fake.client);
    fake.arrive({
      event: 'completed',
      kind: 'library.regeneratePreviews',
      label: verbatimMessage('Generate missing previews'),
      jobId: 'job-1',
      subject: 'films',
      subjectName: 'Films',
    });

    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'completed', jobId: 'job-1' }),
    );
  });

  it('ignores an event it cannot read, rather than throwing', () => {
    const fake = createFakeClient();
    const onEvent = vi.fn();

    watchJobs(onEvent, fake.client);
    fake.arrive({ event: 'something-else' });

    expect(onEvent).not.toHaveBeenCalled();
  });

  it('stops watching when it is told to', () => {
    const fake = createFakeClient();

    const stop = watchJobs(vi.fn(), fake.client);

    stop();

    expect(fake.watching()).toStrictEqual([]);
  });
});

describe('what the server is working on', () => {
  it('reads the scans that are running', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          scans: [
            {
              jobId: 'job-1',
              kind: 'library.scan',
              libraryId: 'lib-1',
              phase: verbatimMessage('probing'),
              processed: 3,
              total: 10,
            },
          ],
        }),
    });

    await expect(fetchRunningScans()).resolves.toMatchObject([{ jobId: 'job-1' }]);
  });

  it('says so when the server refuses, rather than answering with nothing', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403, json: () => Promise.resolve(null) });

    await expect(fetchRunningScans()).rejects.toThrow();
  });

  it('says so when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(fetchRunningScans()).rejects.toThrow();
  });

  it('says so when the answer is not the shape it was promised', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ nope: 1 }),
    });

    await expect(fetchRunningScans()).rejects.toThrow();
  });
});

describe('asking the catalogue what it holds under a name', () => {
  const MATCH = {
    externalId: '329',
    kind: 'movie' as const,
    title: 'Arrival',
    year: 2016,
    overview: null,
    posterUrl: null,
  };

  it('passes the name and the kind on, and answers with what came back', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ matches: [MATCH] }),
    });

    await expect(searchCatalogue('Arrival', 'movie')).resolves.toEqual([MATCH]);
    expect(fetchMock.mock.calls.at(-1)?.[0]).toContain('query=Arrival&kind=movie');
  });

  it('says why the catalogue could not be searched where the server says', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      json: () =>
        Promise.resolve({
          error: 'TMDB is limiting how often Valence can ask. Try again in a minute.',
          code: 'error.sources.sourceIsLimitingHowOften',
          values: { source: 'TMDB' },
        }),
    });

    await expect(searchCatalogue('Arrival', 'movie')).resolves.toEqual({
      problem: 'TMDB is limiting how often Valence can ask. Try again in a minute.',
    });
  });

  it('says it could not search when the server refuses without saying why', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403, json: () => Promise.resolve(null) });

    await expect(searchCatalogue('Arrival', 'movie')).resolves.toEqual({
      problem: 'Couldn’t search. Try again.',
    });
  });

  it('says it could not search when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(searchCatalogue('Arrival', 'movie')).resolves.toEqual({
      problem: 'Couldn’t search. Try again.',
    });
  });

  it('says it could not search when the answer is not one it recognises', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ nope: 1 }),
    });

    await expect(searchCatalogue('Arrival', 'movie')).resolves.toEqual({
      problem: 'Couldn’t search. Try again.',
    });
  });
});

describe('controlling the work queue', () => {
  it('asks the queue to run a number at once', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await expect(setQueueConcurrency(4)).resolves.toBe(true);
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe('/api/admin/jobs/queue/concurrency');
    expect(sentBody()).toEqual({ concurrency: 4 });
  });

  it('holds waiting jobs back, and lets them go', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await setQueuePaused(true);
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe('/api/admin/jobs/queue/pause');

    await setQueuePaused(false);
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe('/api/admin/jobs/queue/resume');
  });

  it('starts one waiting job now, and reports one that was not waiting', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 202, json: () => Promise.resolve({}) });

    await expect(runQueuedJobNow(7)).resolves.toBe(true);
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe('/api/admin/jobs/queue/jobs/7/run-now');

    fetchMock.mockResolvedValue({ ok: false, status: 404, json: () => Promise.resolve({}) });

    await expect(runQueuedJobNow(7)).resolves.toBe(false);
  });

  it('reports a server it could not reach', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(setQueuePaused(true)).resolves.toBe(false);
  });
});

describe('stopping a job and choosing a backend', () => {
  it('asks the server to stop one, by the id it is running under', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 202, json: () => Promise.resolve({}) });

    await expect(cancelJob('job-1')).resolves.toBe(true);
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe('/api/admin/jobs/running/job-1/cancel');
  });

  it('reports a job there was nothing to stop', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: () => Promise.resolve({}) });

    await expect(cancelJob('job-1')).resolves.toBe(false);
  });

  it('reports a server it could not reach to stop anything', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(cancelJob('job-1')).resolves.toBe(false);
  });

  it('sends the preview preset an operator chose', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await expect(savePreviewQuality('low')).resolves.toBe(true);

    const [url, init] = fetchMock.mock.calls.at(-1) ?? [];

    expect(url).toBe('/api/admin/settings');
    expect(init?.method).toBe('PATCH');
    expect(init?.body).toBe(JSON.stringify({ previewQuality: 'low' }));
  });

  it('sends the alerts to leave off the overview to the server', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await expect(saveHiddenAlerts(['memory', 'playback-problems'])).resolves.toBe(true);

    const [url, init] = fetchMock.mock.calls.at(-1) ?? [];

    expect(url).toBe('/api/admin/settings');
    expect(init?.method).toBe('PATCH');
    expect(init?.body).toBe(JSON.stringify({ hiddenAlerts: ['memory', 'playback-problems'] }));
  });

  it('says the alerts were not saved when the server refuses them', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 400, json: () => Promise.resolve({}) });

    await expect(saveHiddenAlerts(['memory'])).resolves.toBe(false);
  });

  it('sends the addresses to accept sign-ins from to the server', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await expect(saveTrustedOrigins(['http://192.168.1.40:8420'])).resolves.toBe(true);

    const [url, init] = fetchMock.mock.calls.at(-1) ?? [];

    expect(url).toBe('/api/admin/settings');
    expect(init?.method).toBe('PATCH');
    expect(init?.body).toBe(JSON.stringify({ trustedOrigins: ['http://192.168.1.40:8420'] }));
  });

  it('says the addresses were not saved when the server refuses them', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 400, json: () => Promise.resolve({}) });

    await expect(saveTrustedOrigins(['ftp://valence.example'])).resolves.toBe(false);
  });

  it('sends how long downloads are kept to the server', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await expect(saveKeepsDownloadsForDays(30)).resolves.toBe(true);

    const [url, init] = fetchMock.mock.calls.at(-1) ?? [];

    expect(url).toBe('/api/admin/settings');
    expect(init?.body).toBe(JSON.stringify({ keepsDownloadsForDays: 30 }));
  });

  it('sends the chosen roundness to the server', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await expect(saveRoundness('round')).resolves.toBe(true);

    const [url, init] = fetchMock.mock.calls.at(-1) ?? [];

    expect(url).toBe('/api/admin/settings');
    expect(init?.body).toBe(JSON.stringify({ roundness: 'round' }));
  });

  it('reports a roundness the server did not take', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403, json: () => Promise.resolve({}) });

    await expect(saveRoundness('sharp')).resolves.toBe(false);
  });

  it('reports a preview preset the server did not take', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403, json: () => Promise.resolve({}) });

    await expect(savePreviewQuality('standard')).resolves.toBe(false);
  });

  it('reports a server it could not reach to change the preview preset', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(savePreviewQuality('high')).resolves.toBe(false);
  });

  it('sends the backend an operator insisted on', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await expect(saveHardwareAccel('nvenc')).resolves.toBe(true);

    const [, init] = fetchMock.mock.calls.at(-1) ?? [];

    expect(init?.body).toContain('nvenc');
  });

  it('reports a backend the server would not take', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(saveHardwareAccel('nvenc')).resolves.toBe(false);
  });
});

describe('messageSession', () => {
  it('tells one tab something', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: () => Promise.resolve(null) });

    expect(await messageSession('tab-1', 'Tea is ready')).toBe(true);
  });

  it('sends the message to that tab s own address', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: () => Promise.resolve(null) });

    await messageSession('tab-1', 'Tea is ready');

    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/admin/sessions/tab-1/message');
  });

  it('carries what is to be said', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: () => Promise.resolve(null) });

    await messageSession('tab-1', 'Tea is ready');

    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      body: JSON.stringify({ text: 'Tea is ready' }),
    });
  });

  it('answers false rather than throwing when the tab has gone', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: () => Promise.resolve(null) });

    expect(await messageSession('gone', 'Tea is ready')).toBe(false);
  });

  it('answers false rather than throwing when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    expect(await messageSession('tab-1', 'Tea is ready')).toBe(false);
  });
});

describe('watchActiveSessions', () => {
  const aClientThat = () => {
    const listeners = new Map<RealtimeTopic, (event: RealtimeEvent) => void>();
    let resumed: (() => void) | null = null;

    const client: RealtimeClient = {
      start: () => {},
      stop: () => {},
      restart: () => {},
      subscribe: (topic, listen) => {
        listeners.set(topic, listen);

        return () => {
          listeners.delete(topic);
        };
      },
      identify: () => {},
      onResumed: (listen) => {
        resumed = listen;

        return () => {
          resumed = null;
        };
      },
      isLive: () => true,
      connectionId: () => null,
      sendParty: () => {},
      askClock: () => {},
      onClockTell: () => () => {},
      onRefused: () => () => {},
      onNeedsPassword: () => () => {},
    };

    return {
      client,
      watching: () => [...listeners.keys()],
      announce: () =>
        listeners.get('sessions')?.({
          kind: 'event',
          topic: 'sessions',
          atMs: 1,
          folded: 0,
          payload: null,
        }),
      reconnect: () => resumed?.(),
    };
  };

  it('reads the sessions once without waiting to be told they changed', async () => {
    answerWith([]);

    const onSessions = vi.fn();
    const fake = aClientThat();

    watchActiveSessions(onSessions, fake.client);

    await vi.waitFor(
      () => {
        expect(onSessions).toHaveBeenCalledWith([]);
      },
      { timeout: 5_000 },
    );
  });

  it('watches the one connection rather than polling for changes', () => {
    answerWith([]);

    watchActiveSessions(vi.fn(), aClientThat().client);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reads them again when the server says they changed', async () => {
    answerWith([]);

    const fake = aClientThat();

    watchActiveSessions(vi.fn(), fake.client);
    fake.announce();

    await vi.waitFor(
      () => {
        expect(fetchMock).toHaveBeenCalledTimes(2);
      },
      { timeout: 5_000 },
    );
  });

  it('reads them again after a connection comes back, having missed what happened', async () => {
    answerWith([]);

    const fake = aClientThat();

    watchActiveSessions(vi.fn(), fake.client);
    fake.reconnect();

    await vi.waitFor(
      () => {
        expect(fetchMock).toHaveBeenCalledTimes(2);
      },
      { timeout: 5_000 },
    );
  });

  it('stops listening, and says nothing more, once it is released', async () => {
    answerWith([]);

    const onSessions = vi.fn();
    const fake = aClientThat();

    const stop = watchActiveSessions(onSessions, fake.client);

    stop();
    onSessions.mockClear();

    expect(fake.watching()).toEqual([]);

    fake.announce();

    await expect(
      vi.waitFor(
        () => {
          expect(onSessions).toHaveBeenCalled();
        },
        { timeout: 250 },
      ),
    ).rejects.toThrow();
  });
});

describe('measureStorage', () => {
  it('asks the server to count what is on disk', async () => {
    answerWith({ cache: null, artwork: null, libraryBytes: 8 });

    await expect(measureStorage()).resolves.toEqual({
      cache: null,
      artwork: null,
      bookPages: null,
      libraryBytes: 8,
    });
  });

  it('reads how much the kept pages of books hold', async () => {
    answerWith({
      cache: null,
      artwork: null,
      bookPages: { count: 300, bytes: 90_000, atMs: 1 },
      libraryBytes: 8,
    });

    await expect(measureStorage()).resolves.toMatchObject({
      bookPages: { count: 300, bytes: 90_000 },
    });
  });

  it('says nothing rather than nought when the server refuses', async () => {
    answerWith({}, false);

    await expect(measureStorage()).resolves.toBeNull();
  });

  it('says nothing rather than throwing when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(measureStorage()).resolves.toBeNull();
  });

  it('says nothing when the answer is not a count', async () => {
    answerWith({ nonsense: true });

    await expect(measureStorage()).resolves.toBeNull();
  });
});

describe('the sessions an operator can act on', () => {
  it('answers false rather than throwing when a pause cannot be sent', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(pauseSession('tab-1')).resolves.toBe(false);
  });

  it('answers false rather than throwing when a resume cannot be sent', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(resumeSession('tab-1')).resolves.toBe(false);
  });
});

describe('searchCatalogue, given an answer it cannot read', () => {
  it('says it could not search rather than throwing', async () => {
    answerWith({ matches: 'not a list' });

    await expect(searchCatalogue('Arrival', 'movie')).resolves.toEqual({
      problem: 'Couldn’t search. Try again.',
    });
  });
});

describe('the picture behind the way in', () => {
  const aPicture = () => new File([new Uint8Array([1, 2, 3])], 'hall.jpg', { type: 'image/jpeg' });

  it('sends the picture as itself, saying what kind it is', async () => {
    answerWith({ splashscreen: '/api/splashscreen?v=a.jpg' });

    await saveSplashscreen(aPicture());

    const [url, init] = fetchMock.mock.calls.at(-1) ?? [];

    expect(url).toBe('/api/admin/splashscreen');
    expect(init?.method).toBe('PUT');
    expect(new Headers(init?.headers).get('content-type')).toBe('image/jpeg');
  });

  it('answers with where the picture is now read from', async () => {
    answerWith({ splashscreen: '/api/splashscreen?v=a.jpg' });

    await expect(saveSplashscreen(aPicture())).resolves.toEqual({
      splashscreen: '/api/splashscreen?v=a.jpg',
    });
  });

  it('passes on the reason the server gave for refusing it', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 413,
      json: () => Promise.resolve({ error: 'The picture must be 16 MB or smaller.' }),
    });

    await expect(saveSplashscreen(aPicture())).resolves.toEqual({
      problem: 'The picture must be 16 MB or smaller.',
    });
  });

  it('says something rather than nothing when a refusal explains itself badly', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error('x')),
    });

    await expect(saveSplashscreen(aPicture())).resolves.toEqual({
      problem: 'The server responded with 500.',
    });
  });

  it('says the server could not be reached rather than blaming the picture', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(saveSplashscreen(aPicture())).resolves.toEqual({
      problem: 'Couldn’t reach the server.',
    });
  });

  it('takes the picture away, and says whether the server agreed', async () => {
    answerWith({ removed: true });

    await expect(removeSplashscreen()).resolves.toBe(true);
    expect(fetchMock.mock.calls.at(-1)?.[1]?.method).toBe('DELETE');

    answerWith({ error: 'Only administrators can do that.' }, false);

    await expect(removeSplashscreen()).resolves.toBe(false);
  });
});

describe('reading the history of job runs', () => {
  const asked = () => String(fetchMock.mock.calls.at(-1)?.[0]);

  it('asks for the runs with nothing filtered where nothing is given', async () => {
    answerWith({ records: [], total: 0 });

    await fetchJobHistory();

    expect(asked()).toBe('/api/admin/jobs/history');
  });

  it('says what to filter by, where it is given', async () => {
    answerWith({ records: [], total: 0 });

    await fetchJobHistory({ kind: 'library.scan', status: 'failed', search: 'abc', limit: 50 });

    expect(asked()).toBe(
      '/api/admin/jobs/history?kind=library.scan&status=failed&search=abc&limit=50',
    );
  });

  it('says how far back and up to when', async () => {
    answerWith({ records: [], total: 0 });

    await fetchJobHistory({ sinceMs: 100, untilMs: 900 });

    expect(asked()).toBe('/api/admin/jobs/history?sinceMs=100&untilMs=900');
  });

  it('says what order to read them in, and how many pages to skip', async () => {
    answerWith({ records: [], total: 0 });

    await fetchJobHistory({ sort: 'longest', offset: 200 });

    expect(asked()).toBe('/api/admin/jobs/history?sort=longest&offset=200');
  });

  it('does not say to skip nothing', async () => {
    answerWith({ records: [], total: 0 });

    await fetchJobHistory({ offset: 0 });

    expect(asked()).toBe('/api/admin/jobs/history');
  });
});
