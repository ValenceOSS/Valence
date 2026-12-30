import { DeviceIdentitySchema } from '@ValenceContracts/schemas/DeviceIdentity';
import { MusicBrainzServerSchema } from '@ValenceContracts/schemas/MusicBrainzServer';
import { WayInMessageSchema } from '@ValenceContracts/schemas/WayInMessage';
import { searchSayingWhy } from '@ValenceClient/admin/searchSayingWhy';
import { StreamLimitSchema } from '@ValenceContracts/schemas/StreamLimit';
import type { WayInMessage } from '@ValenceContracts/schemas/WayInMessage';
import { HardwareSchema } from '@ValenceContracts/schemas/Hardware';
import {
  BookListeningSessionSchema,
  ReadingSessionSchema,
} from '@ValenceContracts/schemas/BookRemote';
import { MessageSchema } from '@ValenceI18n/MessageSchema';
import { t } from '@ValenceI18n/t';
import { RoundnessSchema } from '@ValenceContracts/schemas/Roundness';
import type { Roundness } from '@ValenceContracts/schemas/Roundness';
import { SpokenLanguageSchema } from '@ValenceContracts/schemas/SpokenLanguage';
import type { Language } from '@ValenceI18n/LANGUAGES';
import { DEFAULT_RELEASE_TYPES, ReleaseTypesSchema } from '@ValenceContracts/schemas/MediaRequest';
import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import { ListeningSessionSchema } from '@ValenceContracts/schemas/MusicRemote';
import { z } from 'zod';
import { ClientKindSchema } from '@ValenceContracts/schemas/ClientKind';
import { JobGroupSchema } from '@ValenceContracts/schemas/JobGroup';
import { PreviewQualitySchema } from '@ValenceContracts/schemas/PreviewQuality';
import type { PreviewQuality } from '@ValenceContracts/schemas/PreviewQuality';
import { PlaybackPlanSchema } from '@ValenceContracts/schemas/PlaybackPlan';
import { TranscodeReuseSchema } from '@ValenceContracts/schemas/TranscodeReuse';
import { ScanJobSchema } from '@ValenceClient/library/fetchLibrary';
import {
  JobEventSchema,
  JobRunIssueSchema,
  JobRunPageSchema,
} from '@ValenceContracts/schemas/JobRun';
import type {
  JobEvent,
  JobRunIssue,
  JobRunPage,
  JobRunQuery,
} from '@ValenceContracts/schemas/JobRun';
import { getRealtimeClient } from '@ValenceClient/realtime/getRealtimeClient';
import type { RealtimeClient } from '@ValenceClient/realtime/createRealtimeClient';
import type { ScanJob } from '@ValenceClient/library/fetchLibrary';
import type { LibraryPart } from '@ValenceContracts/schemas/LibraryPart';
import { AllowedAppsSchema } from '@ValenceContracts/schemas/AllowedApps';
import type { AllowedApps } from '@ValenceContracts/schemas/AllowedApps';
import { ToneMappingSchema } from '@ValenceContracts/schemas/ToneMapping';
import {
  HardwareDeviceSettingsSchema,
  WhenDevicesFullSchema,
} from '@ValenceContracts/schemas/DevicePlacement';
import { PlaybackHardwareSchema } from '@ValenceContracts/schemas/PlaybackHardware';
import type { AdminAlert } from '@ValenceContracts/schemas/AdminAlert';

const AdminUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string().nullable(),
  createdAt: z.string(),
});

const AdminOverviewSchema = z.object({
  users: z.array(AdminUserSchema),
  settings: z.object({
    hasCatalogueKey: z.boolean(),
    hasAudioDbKey: z.boolean().default(false),
    hasOmdbKey: z.boolean().default(false),
    hasFanartKey: z.boolean().default(false),
    hasKlipyKey: z.boolean().optional(),
    hasLastFmKey: z.boolean().optional(),
    musicBrainz: MusicBrainzServerSchema.optional(),
    musicBrainzIsReachable: z.boolean().nullable().optional(),
    hasYouTubeKey: z.boolean().optional(),
    hasHardcoverKey: z.boolean().optional(),
    trustedOrigins: z.array(z.string()),
    configuredOrigins: z.array(z.string()).default([]),
    cookieSecure: z.boolean(),
    hardwareAccel: z.string().default(''),
    spreadAcrossDevices: z.boolean().default(false),
    hardwareDevices: HardwareDeviceSettingsSchema.default([]),
    whenDevicesFull: WhenDevicesFullSchema.default('software'),
    previewQuality: PreviewQualitySchema.default('high'),
    usesKeyframeThumbnails: z.boolean().default(false),
    showsProfilesBeforeSignIn: z.boolean().default(false),
    allowedApps: AllowedAppsSchema.optional(),
    fetchesCatalogueTrailers: z.boolean().default(false),
    playsCatalogueTrailers: z.boolean().default(false),
    showsCalendar: z.boolean().optional(),
    usesShortSegments: z.boolean().default(true),
    playsEpisodesGapless: z.boolean().default(true),
    fetchesMusicDetails: z.boolean().default(false),
    requestReleaseTypes: ReleaseTypesSchema.default([...DEFAULT_RELEASE_TYPES]),
    controlsConnectedApps: z.boolean().default(false),
    findsFaces: z.boolean().default(false),
    findsSongs: z.boolean().default(false),
    roundness: RoundnessSchema.optional(),
    language: SpokenLanguageSchema.nullable().optional(),
    hiddenAlerts: z.array(z.string()).default([]),
    certificationRegion: z.string().default('GB'),
    keepsDownloadsForDays: z.number().int().nonnegative().default(14),
    splashscreen: z.string().nullish(),
    wayInMessage: WayInMessageSchema.nullish(),
    telemetryEnabled: z.boolean().default(false),
    usesPushRelay: z.boolean().default(false),
    isTelemetryOffByEnvironment: z.boolean().default(false),
  }),
  transcoder: z.object({
    isReachable: z.boolean(),
    address: z.string(),
    ffmpegVersion: z.string().nullable(),
    ffmpegSupported: z.boolean().default(true),
    hardwareAccels: z.array(z.string()),
    concurrentRenders: z.number().int().nonnegative().default(0),
    toneMapping: ToneMappingSchema.default('unavailable'),
    hardwareToneMaps: z.array(z.string()).default([]),
    unreadableLibraries: z.array(z.object({ name: z.string(), path: z.string() })).default([]),
    chains: z
      .array(
        z.object({
          accel: z.string(),
          shape: z.enum(['preview', 'sheet', 'transcode']),
          bitDepth: z.number().int(),
          works: z.boolean(),
          reason: z.string().nullable().default(null),
        }),
      )
      .default([]),
  }),
  hardware: HardwareSchema.nullable().default(null),
  library: z.object({
    itemCount: z.number(),
    libraryCount: z.number(),
    bytes: z.number().default(0),
  }),
  artwork: z
    .object({ count: z.number(), bytes: z.number(), atMs: z.number() })
    .nullable()
    .default(null),
  bookPages: z
    .object({ count: z.number(), bytes: z.number(), atMs: z.number() })
    .nullable()
    .default(null),
  jobs: z
    .object({
      stalled: z
        .array(
          z.object({
            kind: z.string(),
            label: MessageSchema,
            failures: z.number(),
            everSucceeded: z.boolean(),
            reason: MessageSchema,
          }),
        )
        .default([]),
    })
    .default({ stalled: [] }),
  playback: z.object({ stoppedLastDay: z.number() }).default({ stoppedLastDay: 0 }),
});

const JobFailureSchema = z.object({
  message: z.string(),
  chain: z.array(z.string()),
});

const JobSchema = z.object({
  id: z.number(),
  kind: z.string(),
  subject: z.string(),
  state: z.enum(['queued', 'running', 'finished', 'failed', 'stopped']),
  queuedAtMs: z.number(),
  startedAtMs: z.number().nullable(),
  finishedAtMs: z.number().nullable(),
  correlationId: z.string().nullable().default(null),
  failure: JobFailureSchema.nullable().default(null),
  stoppedBecause: z.string().nullable().default(null),
});

const ProcessUseSchema = z.object({
  pid: z.number(),
  cpuPercent: z.number(),
  memoryBytes: z.number(),
});

const DeploymentMemorySchema = z.object({
  usedBytes: z.number(),
  limitBytes: z.number().nullable().default(null),
});

const DiskUseSchema = z.object({
  mountPoint: z.string(),
  device: z.string().nullable().default(null),
  totalBytes: z.number(),
  availableBytes: z.number(),
});

const DriveActivitySchema = z.object({
  name: z.string(),
  readBytesPerSecond: z.number(),
  writtenBytesPerSecond: z.number(),
  usedBytes: z.number().nullable(),
  filesystemBytes: z.number().nullable(),
});

const NetworkActivitySchema = z.object({
  receivedBytesPerSecond: z.number(),
  sentBytesPerSecond: z.number(),
});

const ArtefactUseSchema = z.object({
  count: z.number(),
  bytes: z.number(),
});

const GraphicsUseSchema = z.object({
  name: z.string(),
  encoderPercent: z.number().nullable(),
  devicePercent: z.number().nullable(),
  measured: z.enum(['wholeMachine', 'valenceOnly']).default('wholeMachine'),
  engines: z
    .object({
      render: z.number().nullable(),
      copy: z.number().nullable(),
      video: z.number().nullable(),
      videoEnhance: z.number().nullable(),
      memoryBytes: z.number().nullable(),
    })
    .nullable()
    .default(null),
});

const ArtefactStoreSchema = z.object({
  root: z.string(),
  survivesRestart: z.boolean(),
});

const MonitorSchema = z.object({
  resources: z.object({
    atMs: z.number(),
    systemCpuPercent: z.number(),
    systemMemoryUsedBytes: z.number(),
    systemMemoryTotalBytes: z.number(),
    cpuCount: z.number(),
    cpuPercents: z.array(z.number()).default([]),
    cpuSpeedsMhz: z.array(z.number()).default([]),
    serviceCpuPercent: z.number(),
    serviceMemoryBytes: z.number(),
    children: z.array(ProcessUseSchema),
    artefacts: ArtefactStoreSchema.nullable().default(null),
    deploymentMemory: DeploymentMemorySchema.nullable().default(null),
    deploymentCpuPercent: z.number().nullable().default(null),
    apiMemoryBytes: z.number().nullable().default(null),
    apiCpuPercent: z.number().nullable().default(null),
    requestsMemoryBytes: z.number().nullable().default(null),
    requestsCpuPercent: z.number().nullable().default(null),
    loadAverage: z.number(),
    disks: z.array(DiskUseSchema).default([]),
    drives: z.array(DriveActivitySchema).default([]),
    network: NetworkActivitySchema.nullable().default(null),
    streamedBytesPerSecond: z.number().nullable().default(null),
    graphics: GraphicsUseSchema.nullable().default(null),
    graphicsNotes: z.array(z.string()).default([]),
  }),
  cache: z
    .object({
      previews: ArtefactUseSchema,
      trickplay: ArtefactUseSchema,
      sessions: ArtefactUseSchema,
      atMs: z.number(),
    })
    .nullable()
    .default(null),
  queue: z.object({
    concurrency: z.number(),
    paused: z.boolean().default(false),
    queued: z.number(),
    running: z.number(),
    jobs: z.array(JobSchema),
  }),
  sessions: z.number(),
  logs: z.array(
    z.object({
      atMs: z.number(),
      level: z.enum(['info', 'warn', 'error']),
      source: z.string(),
      message: z.string(),
    }),
  ),
});

const ActiveSessionSchema = z.object({
  streams: z
    .object({ limit: StreamLimitSchema, now: z.number().int().nonnegative() })
    .nullable()
    .default(null),
  clientId: z.string(),
  accountId: z.string().nullable().default(null),
  profileId: z.string().nullable(),
  profileName: z.string().nullable(),
  isGuest: z.boolean().default(false),
  guestOf: z.string().nullable().default(null),
  fromServer: z.string().nullable().default(null),
  deviceLabel: z.string(),
  device: MessageSchema.nullable().default(null),
  client: MessageSchema.nullable().default(null),
  identity: DeviceIdentitySchema.nullable().catch(null).default(null),
  userAgent: z.string().nullable().default(null),
  clientKind: ClientKindSchema.default('browser'),
  connectedAt: z.number(),
  playback: z
    .object({
      mediaId: z.string(),
      mediaTitle: z.string(),
      seriesTitle: z.string().nullable().default(null),
      seasonNumber: z.number().int().nullable().default(null),
      episodeNumber: z.number().int().nullable().default(null),
      hasPoster: z.boolean(),
      hasBackdrop: z.boolean(),
      mode: z.enum(['direct', 'transcode']),
      plan: PlaybackPlanSchema,
      reuse: TranscodeReuseSchema.nullable().default(null),
      hardware: PlaybackHardwareSchema.nullable().default(null),
      isPlaying: z.boolean(),
      pausedByAdmin: z.boolean(),
      startedAt: z.number(),
      health: z
        .object({
          positionSeconds: z.number(),
          durationSeconds: z.number(),
          bufferedAheadSeconds: z.number(),
          presentedWidth: z.number(),
          presentedHeight: z.number(),
          ageMs: z.number().nonnegative().nullable().optional(),
          reportedAtMs: z.number().optional(),
        })
        .nullable(),
    })
    .nullable(),
  listening: ListeningSessionSchema.nullable().default(null),
  bookListening: BookListeningSessionSchema.nullable().default(null),
  reading: ReadingSessionSchema.nullable().default(null),
  controlledFrom: z.object({ clientId: z.string(), label: z.string() }).nullable().default(null),
  remoteFor: z.object({ clientId: z.string(), label: z.string() }).nullable().default(null),
});

const JobDefinitionSchema = z.object({
  kind: z.string(),
  label: MessageSchema,
  group: JobGroupSchema,
  description: MessageSchema,
  needsLibrary: z.boolean(),
  destructive: z.boolean(),
  takesParts: z.boolean(),
  runsByHand: z.boolean(),
  schedulable: z.boolean(),
});

const ScheduleTriggerSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('startup') }),
  z.object({
    kind: z.literal('everyMinutes'),
    minutes: z.number().int().min(1).max(59),
  }),
  z.object({
    kind: z.literal('everyHours'),
    hours: z.number().int().min(1).max(23),
  }),
  z.object({
    kind: z.literal('daily'),
    hour: z.number().int().min(0).max(23),
    minute: z.number().int().min(0).max(59),
  }),
  z.object({
    kind: z.literal('weekly'),
    dayOfWeek: z.number().int().min(0).max(6),
    hour: z.number().int().min(0).max(23),
    minute: z.number().int().min(0).max(59),
  }),
]);

const JobTriggerSchema = z.object({
  id: z.string(),
  trigger: ScheduleTriggerSchema,
});

const JobScheduleSchema = z.object({
  kind: z.string(),
  triggers: z.array(JobTriggerSchema),
});

const JobSchedulesSchema = z.object({
  schedules: z.array(JobScheduleSchema),
  timezone: z.string().min(1).nullable().default(null),
});

type AdminOverview = z.infer<typeof AdminOverviewSchema>;
type HardwareChain = AdminOverview['transcoder']['chains'][number];
type Monitor = z.infer<typeof MonitorSchema>;
type Job = z.infer<typeof JobSchema>;
type ActiveSession = z.infer<typeof ActiveSessionSchema>;
type JobDefinition = z.infer<typeof JobDefinitionSchema>;
type ScheduleTrigger = z.infer<typeof ScheduleTriggerSchema>;
type JobTrigger = z.infer<typeof JobTriggerSchema>;
type JobSchedules = z.infer<typeof JobSchedulesSchema>;

const RunningScansSchema = z.object({
  scans: z.array(
    z.object({
      jobId: z.string(),
      kind: z.string(),
      libraryId: z.string().nullable(),
      phase: MessageSchema.nullable(),
      processed: z.number().nullable(),
      total: z.number().nullable(),
      item: z.string().nullable().default(null),
    }),
  ),
});

type RunningScan = z.infer<typeof RunningScansSchema>['scans'][number];

/**
 * What the server is working on right now, so a page arriving mid-scan shows its progress rather than
 * an idle library that quietly finishes later.
 */
const fetchRunningScans = async (): Promise<RunningScan[]> => {
  return (await readFromServer('/api/libraries/scans', RunningScansSchema)).scans;
};

const CatalogueMatchesSchema = z.object({
  matches: z.array(
    z.object({
      externalId: z.string(),
      kind: z.enum(['tv', 'movie']),
      title: z.string(),
      year: z.number().nullable(),
      overview: z.string().nullable(),
      posterUrl: z.string().nullable(),
    }),
  ),
});

type CatalogueMatch = z.infer<typeof CatalogueMatchesSchema>['matches'][number];

/**
 * Asks the catalogue what it holds under a name, for the dialog where an operator corrects what a
 * file is.
 *
 * @param query - What to search for.
 * @param kind - Whether to look for films or programmes.
 * @returns What the catalogue offered, or why it could not be asked.
 */
const searchCatalogue = (
  query: string,
  kind: 'tv' | 'movie',
): Promise<CatalogueMatch[] | { problem: string }> =>
  searchSayingWhy(
    `/api/admin/catalogue/search?${new URLSearchParams({ query, kind }).toString()}`,
    CatalogueMatchesSchema,
  );

/**
 * Reads the state of the server as a whole: whether the media service answers, what the libraries
 * hold, how much artwork has been kept, and what it is configured with. The single request the
 * dashboard is built from.
 */
const fetchAdminOverview = async (): Promise<AdminOverview> => {
  return readFromServer('/api/admin/overview', AdminOverviewSchema);
};

/**
 * Reads one measurement of what the machine and the media service are doing. Called repeatedly to
 * build the graphs, which is why it is one reading rather than a history — the page keeps the
 * history it wants and the server keeps none.
 */
const fetchMonitor = async (): Promise<Monitor> => {
  return readFromServer('/api/admin/monitor', MonitorSchema);
};

/**
 * Follows what the media service is doing — sessions, encoders, disk — calling back on every reading
 * rather than being asked, since an operator watching a graph notices anything slower than a second.
 *
 * @param onReading - Told each reading as it arrives.
 * @param client - The connection to watch over, which is the shared one unless a test says otherwise.
 * @returns The function that stops watching.
 */
const watchMonitor = (
  onReading: (reading: Monitor) => void,
  client: RealtimeClient = getRealtimeClient(),
): (() => void) =>
  client.subscribe('monitor', (event) => {
    const parsed = MonitorSchema.safeParse(event.payload);

    if (parsed.success) {
      onReading(parsed.data);
    }
  });

/**
 * Follows a job starting, progressing, and finishing, so the Jobs page reacts as work happens rather
 * than by polling for it.
 *
 * @param onEvent - Told each event as it arrives.
 * @param client - The connection to watch over, which is the shared one unless a test says otherwise.
 * @returns The function that stops watching.
 */
const watchJobs = (
  onEvent: (event: JobEvent) => void,
  client: RealtimeClient = getRealtimeClient(),
): (() => void) =>
  client.subscribe('jobs', (event) => {
    const parsed = JobEventSchema.safeParse(event.payload);

    if (parsed.success) {
      onEvent(parsed.data);
    }
  });

/**
 * Follows who has the application open and what they are watching, as it changes, for the sessions
 * page an operator leaves open.
 *
 * @param onSessions - Told the sessions whenever they change.
 * @param client - The connection to watch over, which is the shared one unless a test says otherwise.
 * @returns The function that stops watching.
 */
const watchActiveSessions = (
  onSessions: (sessions: ActiveSession[]) => void,
  client: RealtimeClient = getRealtimeClient(),
): (() => void) => {
  let watching = true;

  const read = () => {
    void fetchActiveSessions().then((sessions) => {
      if (watching) {
        onSessions(sessions);
      }
    });
  };

  const release = client.subscribe('sessions', read);
  const stopResuming = client.onResumed(read);

  read();

  return () => {
    watching = false;
    release();
    stopResuming();
  };
};

/**
 * Reads every tab that has the app open right now, with who has it and what they are watching. This
 * is presence rather than history: a session appears while it is open and is gone once it is not.
 *
 * The server says how long ago each player last measured its stream, and that becomes a time on
 * this device's own clock, so a position can be moved on from it however far the two clocks differ.
 *
 * @param now - The clock, in milliseconds.
 */
const fetchActiveSessions = async (now: () => number = Date.now): Promise<ActiveSession[]> => {
  const sessions = await readFromServer('/api/admin/sessions', z.array(ActiveSessionSchema));
  const heard = now();

  return sessions.map((session) => {
    const health = session.playback?.health;

    return session.playback === null ||
      health === null ||
      health === undefined ||
      health.ageMs === null ||
      health.ageMs === undefined
      ? session
      : {
          ...session,
          playback: {
            ...session.playback,
            health: { ...health, reportedAtMs: heard - health.ageMs },
          },
        };
  });
};

/**
 * Stops somebody else's stream, which closes their player rather than pausing it — for the case
 * where a session has to end rather than wait.
 *
 * @param clientId - The session to stop.
 */
const stopSession = async (clientId: string): Promise<boolean> => {
  const response = await fetch(`/api/admin/sessions/${clientId}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Pauses somebody else's stream. Not a lock: they can press play again, and it is meant as a way to
 * get somebody's attention rather than to take the film away.
 *
 * @param clientId - The session to pause.
 */
const pauseSession = async (clientId: string): Promise<boolean> => {
  const response = await fetch(`/api/admin/sessions/${clientId}/pause`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Tells one watching tab something, without touching what it is playing.
 *
 * Answers false rather than throwing when the tab has gone, since a viewer closing their laptop
 * between the list being drawn and the message being sent is ordinary rather than a fault.
 *
 * @param clientId - The tab to tell.
 * @param text - What to tell them.
 * @returns Whether it was delivered.
 */
const messageSession = async (clientId: string, text: string): Promise<boolean> => {
  const response = await fetch(`/api/admin/sessions/${clientId}/message`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Lets a stream carry on after an operator paused it, clearing the message the viewer was shown.
 *
 * @param clientId - The session to resume.
 */
const resumeSession = async (clientId: string): Promise<boolean> => {
  const response = await fetch(`/api/admin/sessions/${clientId}/resume`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Reads every job an administrator can start by hand, with what each is for and whether it takes a
 * library. The Work tab is built from what the server offers rather than from a list written into
 * the page, so a job added to the server appears without the page being changed.
 */
const fetchJobDefinitions = async (): Promise<JobDefinition[]> => {
  return (
    await readFromServer(
      '/api/admin/jobs/definitions',
      z.object({ definitions: z.array(JobDefinitionSchema) }),
    )
  ).definitions;
};

/**
 * Starts a job by hand — a scan, a sweep, a rebuild — against one library or against the server as a
 * whole, and answers with the job so the page can watch it.
 *
 * @param kind - Which job.
 * @param libraryId - Which library, for the kinds that take one.
 * @param force - Whether to redo work already done.
 * @param parts - Which parts of the library to clear, for the kind that clears them.
 * @returns The job to watch, or why it was refused.
 */
const runJob = async (
  kind: string,
  libraryId?: string,
  force?: boolean,
  parts?: readonly LibraryPart[],
): Promise<ScanJob | null> => {
  const response = await fetch(`/api/admin/jobs/${kind}/run`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      ...(libraryId === undefined ? {} : { libraryId }),
      ...(force === undefined ? {} : { force }),
      ...(parts === undefined ? {} : { parts }),
    }),
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  return ScanJobSchema.parse(await response.json());
};

/**
 * Asks a running job to stop. A job that has not started is dropped; one that is running is asked,
 * and stops at the next point it can.
 *
 * @param jobId - The job to stop.
 */
const cancelJob = async (jobId: string): Promise<boolean> => {
  const response = await fetch(`/api/admin/jobs/running/${jobId}/cancel`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Holds a running job after the step it is on, until it is resumed.
 *
 * @param jobId - The job to hold.
 * @returns Whether it was running to be held.
 */
const pauseJob = async (jobId: string): Promise<boolean> => {
  const response = await fetch(`/api/admin/jobs/running/${jobId}/pause`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Lets a held job carry on from where it held.
 *
 * @param jobId - The job to let go.
 * @returns Whether it was held to be let go.
 */
const resumeJob = async (jobId: string): Promise<boolean> => {
  const response = await fetch(`/api/admin/jobs/running/${jobId}/resume`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Asks the work queue to run a different number of jobs at once. Lowering it takes effect as running
 * work finishes; nothing already started is cut short.
 *
 * @param concurrency - How many to run at once, from one to sixty-four.
 * @returns Whether the queue accepted it.
 */
const setQueueConcurrency = async (concurrency: number): Promise<boolean> => {
  const response = await fetch('/api/admin/jobs/queue/concurrency', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ concurrency }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Holds back jobs that have not started, or lets them start again. Work already running finishes
 * either way.
 *
 * @param isPaused - Whether to hold waiting jobs back.
 * @returns Whether the queue accepted it.
 */
const setQueuePaused = async (isPaused: boolean): Promise<boolean> => {
  const response = await fetch(`/api/admin/jobs/queue/${isPaused ? 'pause' : 'resume'}`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Starts one waiting job now, past the limit on how many run at once and past a pause.
 *
 * @param jobId - The waiting job.
 * @returns Whether it was still waiting to be told.
 */
const runQueuedJobNow = async (jobId: number): Promise<boolean> => {
  const response = await fetch(`/api/admin/jobs/queue/jobs/${jobId.toString()}/run-now`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Reads the persisted history of job runs, filtered, so the Jobs page can show what actually
 * happened rather than only what the queue is doing this instant.
 *
 * @param query - What to filter the history by.
 * @returns The runs that matched, newest first.
 */
const fetchJobHistory = async (query: Partial<JobRunQuery> = {}): Promise<JobRunPage> => {
  const parameters = new URLSearchParams();

  if (query.kind !== undefined && query.kind !== null) {
    parameters.set('kind', query.kind);
  }

  if (query.status !== undefined && query.status !== null) {
    parameters.set('status', query.status);
  }

  if (query.subject !== undefined && query.subject !== null) {
    parameters.set('subject', query.subject);
  }

  if (query.search !== undefined && query.search !== '') {
    parameters.set('search', query.search);
  }

  if (query.sinceMs !== undefined && query.sinceMs !== null) {
    parameters.set('sinceMs', query.sinceMs.toString());
  }

  if (query.untilMs !== undefined && query.untilMs !== null) {
    parameters.set('untilMs', query.untilMs.toString());
  }

  if (query.sort !== undefined) {
    parameters.set('sort', query.sort);
  }

  if (query.hidesRoutine === true) {
    parameters.set('hidesRoutine', 'true');
  }

  if (query.runningFirst === true) {
    parameters.set('runningFirst', 'true');
  }

  if (query.hasIssues !== undefined && query.hasIssues !== null) {
    parameters.set('hasIssues', query.hasIssues ? 'true' : 'false');
  }

  if (query.offset !== undefined && query.offset > 0) {
    parameters.set('offset', query.offset.toString());
  }

  if (query.limit !== undefined) {
    parameters.set('limit', query.limit.toString());
  }

  const asked = parameters.toString();

  return readFromServer(
    `/api/admin/jobs/history${asked === '' ? '' : `?${asked}`}`,
    JobRunPageSchema,
  );
};

/**
 * Reads the per-item issues one job run accumulated, asked for only once a row is opened rather than
 * carried with every run in the list.
 *
 * @param jobRunId - The run to read issues for.
 */
const fetchJobHistoryIssues = async (jobRunId: string): Promise<JobRunIssue[]> =>
  readFromServer(`/api/admin/jobs/history/${jobRunId}/issues`, z.array(JobRunIssueSchema));

/**
 * Reads what makes each job run on its own — the triggers set against it, which may be several per
 * job or none at all.
 */
const fetchJobSchedules = async (): Promise<JobSchedules> => {
  return readFromServer('/api/admin/jobs/schedules', JobSchedulesSchema);
};

/**
 * Adds one trigger to a job's schedule, answering with the identifier that removes it again, so the
 * page can offer that without reloading everything.
 *
 * @param kind - Which job.
 * @param trigger - The schedule to add.
 * @returns The trigger as stored.
 */
const addJobTrigger = async (
  kind: string,
  trigger: ScheduleTrigger,
): Promise<JobTrigger | null> => {
  const response = await fetch(`/api/admin/jobs/${kind}/triggers`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ trigger }),
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  return JobTriggerSchema.parse(await response.json());
};

/**
 * Removes one trigger from a job, leaving its other triggers alone. A job with no triggers left is
 * not removed, it simply stops running on its own.
 *
 * @param kind - Which job.
 * @param triggerId - The trigger to remove.
 */
const removeJobTrigger = async (kind: string, triggerId: string): Promise<boolean> => {
  const response = await fetch(`/api/admin/jobs/${kind}/triggers/${triggerId}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

const StorageCountSchema = z.object({
  cache: z
    .object({
      previews: ArtefactUseSchema,
      trickplay: ArtefactUseSchema,
      sessions: ArtefactUseSchema,
      atMs: z.number(),
    })
    .nullable(),
  artwork: z.object({ count: z.number(), bytes: z.number(), atMs: z.number() }).nullable(),
  bookPages: z
    .object({ count: z.number(), bytes: z.number(), atMs: z.number() })
    .nullable()
    .default(null),
  libraryBytes: z.number(),
});

type StorageCount = z.infer<typeof StorageCountSchema>;

/**
 * Asks the server and the media service to count what they are holding on disk. Counting walks whole
 * directories, so it is asked for rather than measured continuously, and the answer arrives with the
 * next reading rather than from this call.
 */
const measureStorage = async (): Promise<StorageCount | null> => {
  const response = await fetch('/api/admin/storage/measure', { method: 'POST' }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  const parsed = StorageCountSchema.safeParse(await response.json().catch(() => null));

  return parsed.success ? parsed.data : null;
};

/**
 * Sets which encoder transcodes should use, or leaves it to Valence. Takes effect on the next session
 * rather than on the ones already running, which keep the encoder they started with.
 *
 * @param hardwareAccel - The encoder to force, or an empty string for automatic.
 * @returns Whether the setting was written.
 */
const saveHardwareAccel = async (hardwareAccel: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ hardwareAccel }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets how good the server makes its hover previews. Every preview is made again at the new preset in
 * the background, so the change shows as clips are remade rather than all at once.
 *
 * @param previewQuality - The preset to make them at.
 * @returns Whether the setting was written.
 */
/**
 * Sets whether the way in shows who lives here before anybody has signed in.
 *
 * Off, the wall of faces is replaced by an address and a password, and nobody who has not signed in
 * can read the household's names, pictures or identifiers.
 *
 * @param showsProfilesBeforeSignIn - Whether to show the faces.
 * @returns Whether the setting was written.
 */
/**
 * Sets whether the catalogue is asked for a trailer alongside everything else it is asked for.
 *
 * Off by default, and off is the honest default: playing one frames a page from a video host, which
 * is the only thing Valence does that reaches outside the server it is installed on. A trailer on
 * disk needs none of this and is always preferred to one fetched.
 *
 * @param fetchesCatalogueTrailers - Whether to fetch and offer them.
 * @returns Whether the setting was written.
 */
const saveFetchesCatalogueTrailers = async (
  fetchesCatalogueTrailers: boolean,
): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ fetchesCatalogueTrailers }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether the Calendar is offered beside Discover, for those who may ask for titles. Off by
 * default.
 *
 * @param showsCalendar - Whether to offer it.
 * @returns Whether the setting was written.
 */
const saveShowsCalendar = async (showsCalendar: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ showsCalendar }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether a film or programme somebody may ask for plays its trailer silently behind the top
 * of its page, streamed from YouTube through the server.
 *
 * Off by default: it has the server look the trailer up with yt-dlp, which YouTube's terms do not
 * allow and which YouTube may refuse, so it is the administrator's to choose.
 *
 * @param playsCatalogueTrailers - Whether to play them.
 * @returns Whether the setting was written.
 */
const savePlaysCatalogueTrailers = async (playsCatalogueTrailers: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ playsCatalogueTrailers }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets which alerts are left out of what needs attention on the admin overview, for every
 * administrator on this server.
 *
 * @param hiddenAlerts - The alerts to leave out.
 * @returns Whether the setting was written.
 */
const saveHiddenAlerts = async (hiddenAlerts: readonly AdminAlert[]): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ hiddenAlerts }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether films are sent in short segments, which start and seek sooner over a slow
 * connection at the cost of more requests.
 *
 * @param usesShortSegments - Whether to send them short.
 * @returns Whether the setting was written.
 */
const saveUsesShortSegments = async (usesShortSegments: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ usesShortSegments }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether the next episode is made ready before the one playing ends and follows on with no
 * gap, rather than starting only once the last has ended.
 *
 * @param playsEpisodesGapless - Whether episodes follow on with no gap.
 * @returns Whether the setting was written.
 */
const savePlaysEpisodesGapless = async (playsEpisodesGapless: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ playsEpisodesGapless }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether seek-bar thumbnails are made from keyframes alone, which is much faster but can show
 * a moment a few seconds away from the one they are for.
 *
 * @param usesKeyframeThumbnails - Whether thumbnails are made from keyframes alone.
 * @returns Whether the setting was written.
 */
const saveUsesKeyframeThumbnails = async (usesKeyframeThumbnails: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ usesKeyframeThumbnails }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether the server sends its one anonymous report a day.
 *
 * @param telemetryEnabled - Whether to send it.
 * @returns Whether the setting was written.
 */
const saveTelemetryEnabled = async (telemetryEnabled: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ telemetryEnabled }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether this server wakes its people's phones through Valence's push relay, which is told
 * where to send a push but never what a notification says.
 *
 * @param usesPushRelay - Whether to use it.
 * @returns Whether the setting was written.
 */
const saveUsesPushRelay = async (usesPushRelay: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ usesPushRelay }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether a music library's missing covers, artist photographs, music videos and song words
 * are looked for on the web, which reaches outside the server just as a fetched trailer does.
 *
 * @param fetchesMusicDetails - Whether to look for them.
 * @returns Whether the setting was written.
 */
const saveFetchesMusicDetails = async (fetchesMusicDetails: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ fetchesMusicDetails }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets which kinds of record a request to watch an artist asks for where nobody says otherwise —
 * their albums, and whatever else this household cares to keep.
 *
 * @param requestReleaseTypes - The kinds to watch for.
 * @returns Whether the setting was written.
 */
/**
 * Sets how round every corner in the application is, for everybody who uses this server.
 *
 * @param roundness - The level.
 * @returns Whether the setting was written.
 */
const saveRoundness = async (roundness: Roundness): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ roundness }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets the language this server speaks to everybody who has not chosen one of their own, or lets
 * each device speak its own again.
 *
 * @param language - The language, or nothing to follow each device.
 * @returns Whether the setting was written.
 */
const saveServerLanguage = async (language: Language | null): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ language }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets the message the sign in and profile pages show under their heading, or takes it away.
 *
 * @param wayInMessage - What it says and in which colour, or null for no message.
 * @returns Whether the setting was written.
 */
const saveWayInMessage = async (wayInMessage: WayInMessage | null): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ wayInMessage }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets whether Valence controls the connected apps libraries hand their requests to, listing and
 * fetching their releases from a title's page, or leaves that to the apps themselves.
 *
 * @param controlsConnectedApps - Whether it does.
 * @returns Whether the setting was written.
 */
const saveControlsConnectedApps = async (controlsConnectedApps: boolean): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ controlsConnectedApps }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Turns finding who is on screen, or which songs play, on or off.
 *
 * @param finding - Which of the two to change, and to what.
 * @returns Whether it was written.
 */
const saveOnScreenFinding = async (finding: {
  findsFaces?: boolean;
  findsSongs?: boolean;
}): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(finding),
  }).catch(() => null);

  return response !== null && response.ok;
};

const saveRequestReleaseTypes = async (
  requestReleaseTypes: readonly ReleaseType[],
): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ requestReleaseTypes }),
  }).catch(() => null);

  return response !== null && response.ok;
};

const SplashscreenAnswerSchema = z.union([
  z.object({ splashscreen: z.string() }),
  z.object({ error: z.string() }),
]);

/**
 * Puts a picture behind the way in, in place of whatever was there.
 *
 * @param file - The picture.
 * @returns Where the picture is now read from, or why the server would not take it.
 */
const saveSplashscreen = async (
  file: File,
): Promise<{ splashscreen: string } | { problem: string }> => {
  const response = await fetch('/api/admin/splashscreen', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'content-type': file.type },
    body: file,
  }).catch(() => null);

  if (response === null) {
    return { problem: t('common.theServerCouldNotBeReached') };
  }

  const answer = SplashscreenAnswerSchema.safeParse(await response.json().catch(() => null));

  if (response.ok && answer.success && 'splashscreen' in answer.data) {
    return { splashscreen: answer.data.splashscreen };
  }

  return {
    problem:
      answer.success && 'error' in answer.data
        ? answer.data.error
        : t('common.theServerAnsweredStatus', { status: response.status.toString() }),
  };
};

/**
 * Takes the picture away from behind the way in, putting the generated background back.
 *
 * @returns Whether the server agreed.
 */
const removeSplashscreen = async (): Promise<boolean> => {
  const response = await fetch('/api/admin/splashscreen', {
    method: 'DELETE',
    credentials: 'same-origin',
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets which Valence apps may connect to this server. The web is not among them, since it is how
 * this is set.
 *
 * @param allowedApps - Whether the desktop, phone and television apps may each connect.
 * @returns Whether it was saved.
 */
const saveAllowedApps = async (allowedApps: AllowedApps): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ allowedApps }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets the addresses this server accepts sign-ins from, beside the ones its environment names.
 *
 * @param trustedOrigins - Every address to trust, as origins.
 * @returns Whether it was saved.
 */
const saveTrustedOrigins = async (trustedOrigins: readonly string[]): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ trustedOrigins }),
  }).catch(() => null);

  return response !== null && response.ok;
};

const saveShowsProfilesBeforeSignIn = async (
  showsProfilesBeforeSignIn: boolean,
): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ showsProfilesBeforeSignIn }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets the country whose certificates this server reads, so that a ceiling means what a household
 * expects it to mean. Every certificate a catalogue held is already stored, so changing this reads
 * them again rather than fetching or rescanning anything.
 *
 * @param certificationRegion - The two-letter country.
 * @returns Whether it was written.
 */
const saveCertificationRegion = async (certificationRegion: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ certificationRegion }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets how many days a prepared download is kept after it was last asked for.
 *
 * @param keepsDownloadsForDays - The number of days, where nought keeps them until deleted.
 * @returns Whether it was written.
 */
const saveKeepsDownloadsForDays = async (keepsDownloadsForDays: number): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ keepsDownloadsForDays }),
  }).catch(() => null);

  return response !== null && response.ok;
};

const savePreviewQuality = async (previewQuality: PreviewQuality): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ previewQuality }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Sets the key Valence reads metadata with. Without one, titles, artwork and years come from filenames
 * alone.
 *
 * @param catalogueApiKey - The key to use.
 * @returns Whether it was written.
 */
const saveCatalogueKey = async (catalogueApiKey: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ catalogueApiKey }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Saves the Last.fm key artists like the ones somebody plays are found with. Without one Deezer is
 * asked instead.
 *
 * @param lastFmKey - The key.
 * @returns Whether it was written.
 */
const saveLastFmKey = async (lastFmKey: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ lastFmKey }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Saves the YouTube Data API key public YouTube and YouTube Music playlists are imported with.
 *
 * @param youTubeKey - The key.
 * @returns Whether it was written.
 */
const saveYouTubeKey = async (youTubeKey: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ youTubeKey }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Saves the Hardcover key the audiobooks people are reading now are found with. Without one, Audible's
 * best sellers are shown instead.
 *
 * @param hardcoverKey - The key.
 * @returns Whether it was written.
 */
const saveHardcoverKey = async (hardcoverKey: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ hardcoverKey }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Saves the TheAudioDB key music is looked up with, in place of the free one, which answers with
 * only a single music video for each artist.
 *
 * @param audioDbKey - The key.
 * @returns Whether it was written.
 */
const saveAudioDbKey = async (audioDbKey: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ audioDbKey }),
  }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Saves the OMDb key Rotten Tomatoes scores are looked up with. Without one titles simply carry no
 * score.
 *
 * @param omdbKey - The key.
 * @returns Whether it was written.
 */
const saveOmdbKey = async (omdbKey: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ omdbKey }),
  }).catch(() => null);

  return response !== null && response.ok;
};

export type {
  CatalogueMatch,
  ActiveSession,
  AdminOverview,
  HardwareChain,
  Job,
  JobDefinition,
  JobSchedules,
  JobTrigger,
  Monitor,
  ScheduleTrigger,
  StorageCount,
};

export {
  fetchAdminOverview,
  fetchRunningScans,
  searchCatalogue,
  fetchMonitor,
  watchMonitor,
  watchJobs,
  saveCatalogueKey,
  saveHardwareAccel,
  savePreviewQuality,
  saveRoundness,
  saveServerLanguage,
  saveWayInMessage,
  saveCertificationRegion,
  saveKeepsDownloadsForDays,
  saveAllowedApps,
  saveTrustedOrigins,
  saveShowsProfilesBeforeSignIn,
  saveFetchesCatalogueTrailers,
  savePlaysCatalogueTrailers,
  saveShowsCalendar,
  saveHiddenAlerts,
  saveUsesShortSegments,
  savePlaysEpisodesGapless,
  saveUsesKeyframeThumbnails,
  saveFetchesMusicDetails,
  saveTelemetryEnabled,
  saveUsesPushRelay,
  saveControlsConnectedApps,
  saveOnScreenFinding,
  saveRequestReleaseTypes,
  saveAudioDbKey,
  saveLastFmKey,
  saveOmdbKey,
  saveSplashscreen,
  removeSplashscreen,
  fetchActiveSessions,
  watchActiveSessions,
  stopSession,
  pauseSession,
  messageSession,
  resumeSession,
  fetchJobDefinitions,
  runJob,
  cancelJob,
  pauseJob,
  resumeJob,
  setQueueConcurrency,
  setQueuePaused,
  runQueuedJobNow,
  fetchJobHistory,
  fetchJobHistoryIssues,
  fetchJobSchedules,
  addJobTrigger,
  removeJobTrigger,
  measureStorage,
  saveYouTubeKey,
  saveHardcoverKey,
};
