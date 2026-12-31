import { WayInMessageSchema } from "@ValenceContracts/schemas/WayInMessage";
import {
  MusicBrainzServerChangeSchema,
  MusicBrainzServerSchema,
} from "@ValenceContracts/schemas/MusicBrainzServer";
import { SOURCE_TROUBLE_RESPONSE } from "@ValenceServer/routes/SOURCE_TROUBLE_RESPONSE";
import { StreamLimitSchema } from "@ValenceContracts/schemas/StreamLimit";
import { HardwareSchema } from "@ValenceContracts/schemas/Hardware";
import { RecentViewingListSchema } from "@ValenceContracts/schemas/RecentViewing";
import { MessageSchema } from "@ValenceI18n/MessageSchema";
import { DeviceIdentityWireSchema } from "@ValenceContracts/schemas/DeviceIdentity";
import { createRoute, z } from "@hono/zod-openapi";
import { HiddenAlertsSchema } from "@ValenceContracts/schemas/AdminAlert";
import { RefusalSchema } from "@ValenceContracts/schemas/Refusal";
import { ReleaseTypesSchema } from "@ValenceContracts/schemas/MediaRequest";
import { ListeningSessionSchema } from "@ValenceContracts/schemas/MusicRemote";
import {
  BookListeningSessionSchema,
  ReadingSessionSchema,
} from "@ValenceContracts/schemas/BookRemote";
import { PlaybackPlanSchema } from "@ValenceContracts/schemas/PlaybackPlan";
import { RoundnessSchema } from "@ValenceContracts/schemas/Roundness";
import { SpokenLanguageSchema } from "@ValenceContracts/schemas/SpokenLanguage";
import { PREVIEW_QUALITIES } from "@ValenceContracts/schemas/PreviewQuality";
import { TranscodeReuseSchema } from "@ValenceContracts/schemas/TranscodeReuse";
import { JobRunRequestSchema } from "@ValenceServer/jobs/jobDefinitions";
import { JobGroupSchema } from "@ValenceContracts/schemas/JobGroup";
import { ScheduleTriggerSchema } from "@ValenceServer/jobs/scheduleTrigger";
import {
  LogFacetsQuerySchema,
  LogFacetsSchema,
  LogHistogramQuerySchema,
  LogHistogramSchema,
  LogPageSchema,
  LogQuerySchema,
} from "@ValenceContracts/schemas/Log";
import {
  JobRunIssueSchema,
  JobRunPageSchema,
  JobRunRecordSchema,
  JobRunSortSchema,
  JobRunStatusSchema,
  JobStatsSchema,
} from "@ValenceContracts/schemas/JobRun";
import {
  ResourceSampleHistorySchema,
  ResourceSampleRangeSchema,
} from "@ValenceContracts/schemas/ResourceSample";
import { SessionMessageSchema } from "@ValenceContracts/schemas/SessionMessage";
import { ScanAccepted } from "@ValenceServer/routes/LibraryRoute";
import { AllowedAppsSchema } from "@ValenceContracts/schemas/AllowedApps";
import { ToneMappingSchema } from "@ValenceContracts/schemas/ToneMapping";
import { HardwareTestReportSchema } from "@ValenceContracts/schemas/HardwareTestReport";
import {
  HardwareDeviceSettingsSchema,
  WhenDevicesFullSchema,
} from "@ValenceContracts/schemas/DevicePlacement";
import { PlacedDeviceSchema } from "@ValenceContracts/schemas/TranscodeDevice";
import { PlaybackHardwareSchema } from "@ValenceContracts/schemas/PlaybackHardware";

const AdminError = RefusalSchema.openapi("AdminError");

const AdminUserSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    role: z.string().nullable(),
    createdAt: z.string(),
  })
  .openapi("AdminUser");

const AdminSettingsSchema = z
  .object({
    hasCatalogueKey: z.boolean(),
    hasAudioDbKey: z.boolean(),
    hasOmdbKey: z.boolean(),
    hasFanartKey: z.boolean().optional(),
    hasKlipyKey: z.boolean().optional(),
    hasLastFmKey: z.boolean().optional(),
    musicBrainz: MusicBrainzServerSchema.optional(),
    musicBrainzIsReachable: z.boolean().nullable().optional(),
    hasYouTubeKey: z.boolean().optional(),
    hasHardcoverKey: z.boolean().optional(),
    trustedOrigins: z.array(z.string()),
    configuredOrigins: z.array(z.string()),
    cookieSecure: z.boolean(),
    hardwareAccel: z.string(),
    spreadAcrossDevices: z.boolean(),
    hardwareDevices: HardwareDeviceSettingsSchema,
    whenDevicesFull: WhenDevicesFullSchema,
    previewQuality: z.enum(PREVIEW_QUALITIES),
    usesKeyframeThumbnails: z.boolean().default(false),
    certificationRegion: z.string().length(2),
    showsProfilesBeforeSignIn: z.boolean(),
    allowedApps: AllowedAppsSchema,
    fetchesCatalogueTrailers: z.boolean(),
    playsCatalogueTrailers: z.boolean().default(false),
    showsCalendar: z.boolean().default(false),
    usesShortSegments: z.boolean(),
    playsEpisodesGapless: z.boolean(),
    fetchesMusicDetails: z.boolean(),
    requestReleaseTypes: ReleaseTypesSchema,
    controlsConnectedApps: z.boolean(),
    findsFaces: z.boolean(),
    findsSongs: z.boolean(),
    roundness: RoundnessSchema,
    language: SpokenLanguageSchema.nullable().default(null),
    hiddenAlerts: z.array(z.string()).default([]),
    keepsDownloadsForDays: z.number().int().nonnegative(),
    splashscreen: z.string().nullable(),
    wayInMessage: WayInMessageSchema.nullable().default(null),
    telemetryEnabled: z.boolean().default(false),
    usesPushRelay: z.boolean().default(false),
    isTelemetryOffByEnvironment: z.boolean().default(false),
  })
  .openapi("AdminSettings");

const AdminOverviewSchema = z
  .object({
    users: z.array(AdminUserSchema),
    settings: AdminSettingsSchema,
    transcoder: z.object({
      isReachable: z.boolean(),
      address: z.string(),
      ffmpegVersion: z.string().nullable(),
      ffmpegSupported: z.boolean().default(true),
      hardwareAccels: z.array(z.string()),
      concurrentRenders: z.number().int().nonnegative().default(0),
      toneMapping: ToneMappingSchema.default("unavailable"),
      hardwareToneMaps: z.array(z.string()).default([]),
      unreadableLibraries: z.array(z.object({ name: z.string(), path: z.string() })).default([]),
      chains: z
        .array(
          z.object({
            accel: z.string(),
            shape: z.enum(["preview", "sheet", "transcode"]),
            bitDepth: z.number().int(),
            works: z.boolean(),
            reason: z.string().nullable().default(null),
          }),
        )
        .default([]),
    }),
    hardware: HardwareSchema.nullable().default(null),
    library: z.object({
      itemCount: z.number().int().nonnegative(),
      libraryCount: z.number().int().nonnegative(),
      bytes: z.number().nonnegative().default(0),
    }),
    artwork: z
      .object({
        count: z.number().int().nonnegative(),
        bytes: z.number().int().nonnegative(),
        atMs: z.number().int().nonnegative(),
      })
      .nullable()
      .default(null),
    bookPages: z
      .object({
        count: z.number().int().nonnegative(),
        bytes: z.number().int().nonnegative(),
        atMs: z.number().int().nonnegative(),
      })
      .nullable()
      .default(null),
    jobs: z
      .object({
        stalled: z.array(
          z.object({
            kind: z.string(),
            label: MessageSchema,
            failures: z.number().int().positive(),
            everSucceeded: z.boolean(),
            reason: MessageSchema,
          }),
        ),
      })
      .default({ stalled: [] }),
    playback: z
      .object({ stoppedLastDay: z.number().int().nonnegative() })
      .default({ stoppedLastDay: 0 }),
  })
  .openapi("AdminOverview");

const ArtefactUseSchema = z.object({
  count: z.number().int().nonnegative(),
  bytes: z.number().int().nonnegative(),
});

const AdminSettingsRequestSchema = z
  .object({
    catalogueApiKey: z.string().optional(),
    audioDbKey: z.string().optional(),
    omdbKey: z.string().optional(),
    fanartKey: z.string().optional(),
    klipyKey: z.string().optional(),
    lastFmKey: z.string().optional(),
    musicBrainz: MusicBrainzServerChangeSchema.optional(),
    youTubeKey: z.string().optional(),
    hardcoverKey: z.string().optional(),
    hardwareAccel: z.string().optional(),
    spreadAcrossDevices: z.boolean().optional(),
    hardwareDevices: HardwareDeviceSettingsSchema.optional(),
    whenDevicesFull: WhenDevicesFullSchema.optional(),
    previewQuality: z.enum(PREVIEW_QUALITIES).optional(),
    usesKeyframeThumbnails: z.boolean().optional(),
    certificationRegion: z.string().length(2).optional(),
    showsProfilesBeforeSignIn: z.boolean().optional(),
    allowedApps: AllowedAppsSchema.optional(),
    fetchesCatalogueTrailers: z.boolean().optional(),
    playsCatalogueTrailers: z.boolean().optional(),
    showsCalendar: z.boolean().optional(),
    usesShortSegments: z.boolean().optional(),
    playsEpisodesGapless: z.boolean().optional(),
    fetchesMusicDetails: z.boolean().optional(),
    requestReleaseTypes: ReleaseTypesSchema.optional(),
    controlsConnectedApps: z.boolean().optional(),
    findsFaces: z.boolean().optional(),
    findsSongs: z.boolean().optional(),
    roundness: RoundnessSchema.optional(),
    language: SpokenLanguageSchema.nullable().optional(),
    hiddenAlerts: HiddenAlertsSchema.optional(),
    keepsDownloadsForDays: z.number().int().nonnegative().max(3650).optional(),
    wayInMessage: WayInMessageSchema.nullable().optional(),
    telemetryEnabled: z.boolean().optional(),
    usesPushRelay: z.boolean().optional(),
    trustedOrigins: z.array(z.string().max(2048)).max(64).optional(),
  })
  .openapi("AdminSettingsRequest");

const CatalogueMatchSchema = z
  .object({
    externalId: z.string(),
    kind: z.enum(["tv", "movie"]),
    title: z.string(),
    year: z.number().int().nullable(),
    overview: z.string().nullable(),
    posterUrl: z.string().nullable(),
  })
  .openapi("CatalogueMatch");

const searchCatalogueRoute = createRoute({
  method: "get",
  path: "/api/admin/catalogue/search",
  tags: ["Admin"],
  summary: "Search the metadata catalogue by name",
  request: {
    query: z.object({ query: z.string().min(1), kind: z.enum(["tv", "movie"]) }),
  },
  responses: {
    200: {
      description: "What the catalogue offers under that name",
      content: {
        "application/json": {
          schema: z.object({ matches: z.array(CatalogueMatchSchema) }).openapi("CatalogueMatches"),
        },
      },
    },
    403: {
      description: "Only an administrator may ask",
      content: { "application/json": { schema: RefusalSchema } },
    },
    ...SOURCE_TROUBLE_RESPONSE,
  },
});

const adminOverviewRoute = createRoute({
  method: "get",
  path: "/api/admin/overview",
  tags: ["Admin"],
  summary: "Read the state of the server",
  responses: {
    200: {
      description: "The state of the server",
      content: { "application/json": { schema: AdminOverviewSchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const AdminSessionSchema = z
  .object({
    clientId: z.string(),
    accountId: z.string().nullable(),
    profileId: z.string().nullable(),
    profileName: z.string().nullable(),
    isGuest: z.boolean(),
    guestOf: z.string().nullable(),
    fromServer: z.string().nullable(),
    deviceLabel: z.string(),
    device: MessageSchema,
    client: MessageSchema.nullable(),
    identity: DeviceIdentityWireSchema.nullable(),
    userAgent: z.string().nullable(),
    connectedAt: z.number(),
    playback: z
      .object({
        mediaId: z.string(),
        mediaTitle: z.string(),
        seriesTitle: z.string().nullable(),
        seasonNumber: z.number().int().nullable(),
        episodeNumber: z.number().int().nullable(),
        hasPoster: z.boolean(),
        hasBackdrop: z.boolean(),
        mode: z.enum(["direct", "transcode"]),
        plan: PlaybackPlanSchema,
        reuse: TranscodeReuseSchema.nullable(),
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
            ageMs: z.number().nullable(),
          })
          .nullable(),
      })
      .nullable(),
    listening: ListeningSessionSchema.nullable().default(null),
    bookListening: BookListeningSessionSchema.nullable().default(null),
    reading: ReadingSessionSchema.nullable().default(null),
    controlledFrom: z.object({ clientId: z.string(), label: z.string() }).nullable().default(null),
    remoteFor: z.object({ clientId: z.string(), label: z.string() }).nullable().default(null),
    streams: z
      .object({ limit: StreamLimitSchema, now: z.number().int().nonnegative() })
      .nullable()
      .default(null),
  })
  .openapi("AdminSession");

const adminSessionsRoute = createRoute({
  method: "get",
  path: "/api/admin/sessions",
  tags: ["Admin"],
  summary: "List every open tab",
  responses: {
    200: {
      description: "Every open tab",
      content: { "application/json": { schema: z.array(AdminSessionSchema) } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminWatchHistoryRoute = createRoute({
  method: "get",
  path: "/api/admin/history",
  tags: ["Admin"],
  summary: "List what was watched lately, by whom and on what",
  request: {
    query: z.object({ limit: z.coerce.number().int().min(1).max(500).optional() }),
  },
  responses: {
    200: {
      description: "The most recent viewings across every profile, newest first",
      content: { "application/json": { schema: RecentViewingListSchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminStopSessionRoute = createRoute({
  method: "delete",
  path: "/api/admin/sessions/{clientId}",
  tags: ["Admin"],
  summary: "Stop a viewer’s stream",
  request: { params: z.object({ clientId: z.string().min(1) }) },
  responses: {
    204: { description: "The stream was stopped" },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "That tab is not open",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminPauseSessionRoute = createRoute({
  method: "post",
  path: "/api/admin/sessions/{clientId}/pause",
  tags: ["Admin"],
  summary: "Pause a viewer’s stream",
  request: { params: z.object({ clientId: z.string().min(1) }) },
  responses: {
    204: { description: "The stream was paused" },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "That tab is not open",
      content: { "application/json": { schema: AdminError } },
    },
    409: {
      description: "That tab is not watching anything",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminMessageSessionRoute = createRoute({
  method: "post",
  path: "/api/admin/sessions/{clientId}/message",
  tags: ["Admin"],
  summary: "Tell a viewer something, without touching what they are watching",
  request: {
    params: z.object({ clientId: z.string().min(1) }),
    body: { content: { "application/json": { schema: SessionMessageSchema } } },
  },
  responses: {
    204: { description: "The message was delivered" },
    403: {
      description: "Not allowed to message viewers",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "That tab is not open",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminResumeSessionRoute = createRoute({
  method: "post",
  path: "/api/admin/sessions/{clientId}/resume",
  tags: ["Admin"],
  summary: "Resume a viewer’s stream",
  request: { params: z.object({ clientId: z.string().min(1) }) },
  responses: {
    204: { description: "The stream was resumed" },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "That tab is not open",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminSettingsRoute = createRoute({
  method: "patch",
  path: "/api/admin/settings",
  tags: ["Admin"],
  summary: "Change the settings an operator owns",
  request: {
    body: { content: { "application/json": { schema: AdminSettingsRequestSchema } } },
  },
  responses: {
    200: {
      description: "What the settings now are",
      content: { "application/json": { schema: AdminSettingsSchema } },
    },
    400: {
      description: "An address that is not a web address",
      content: { "application/json": { schema: AdminError } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const AdminJobDefinitionSchema = z
  .object({
    kind: z.string(),
    label: MessageSchema,
    group: JobGroupSchema,
    description: MessageSchema,
    needsLibrary: z.boolean(),
    destructive: z.boolean(),
    takesParts: z.boolean(),
    runsByHand: z.boolean(),
    schedulable: z.boolean(),
  })
  .openapi("AdminJobDefinition");

const adminJobDefinitionsRoute = createRoute({
  method: "get",
  path: "/api/admin/jobs/definitions",
  tags: ["Admin"],
  summary: "List the jobs an admin can start on demand",
  responses: {
    200: {
      description: "Every runnable job",
      content: {
        "application/json": {
          schema: z.object({ definitions: z.array(AdminJobDefinitionSchema) }),
        },
      },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const AdminJobRunRequestSchema = JobRunRequestSchema.openapi("AdminJobRunRequest");

const adminRunJobRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/{kind}/run",
  tags: ["Admin"],
  summary: "Start a job on demand",
  request: {
    params: z.object({ kind: z.string().min(1) }),
    body: { content: { "application/json": { schema: AdminJobRunRequestSchema } } },
  },
  responses: {
    202: {
      description: "The job was queued",
      content: { "application/json": { schema: ScanAccepted } },
    },
    400: {
      description: "A job that clears parts of a library was not told which",
      content: { "application/json": { schema: AdminError } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "No such job kind or library, or nothing of those parts in the library",
      content: { "application/json": { schema: AdminError } },
    },
    409: {
      description: "A job that starts itself when there is work for it",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminCancelJobRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/running/{jobId}/cancel",
  tags: ["Admin"],
  summary: "Stop a job that is queued or running",
  request: {
    params: z.object({ jobId: z.string().min(1) }),
  },
  responses: {
    202: {
      description: "The job was asked to stop",
      content: { "application/json": { schema: z.object({ jobId: z.string() }) } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "Nothing to stop under that id",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminPauseJobRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/running/{jobId}/pause",
  tags: ["Admin"],
  summary: "Hold a running job after the step it is on",
  request: {
    params: z.object({ jobId: z.string().min(1) }),
  },
  responses: {
    200: {
      description: "The job holds after the step it is on until it is resumed",
      content: {
        "application/json": { schema: z.object({ jobId: z.string(), isPaused: z.boolean() }) },
      },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "Nothing running under that id",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminResumeJobRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/running/{jobId}/resume",
  tags: ["Admin"],
  summary: "Let a held job carry on",
  request: {
    params: z.object({ jobId: z.string().min(1) }),
  },
  responses: {
    200: {
      description: "The job carries on from where it held",
      content: {
        "application/json": { schema: z.object({ jobId: z.string(), isPaused: z.boolean() }) },
      },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "Nothing running under that id",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminQueueConcurrencyRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/queue/concurrency",
  tags: ["Admin"],
  summary: "Change how many background jobs run at once",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.object({ concurrency: z.number().int().min(1).max(64) }),
        },
      },
    },
  },
  responses: {
    200: {
      description: "The queue now runs this many at once",
      content: { "application/json": { schema: z.object({ concurrency: z.number() }) } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    502: {
      description: "The media service could not be reached",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminQueuePauseRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/queue/pause",
  tags: ["Admin"],
  summary: "Hold back background jobs that have not started",
  responses: {
    200: {
      description: "Waiting jobs are held back until the queue is resumed",
      content: { "application/json": { schema: z.object({ isPaused: z.literal(true) }) } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    502: {
      description: "The media service could not be reached",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminQueueResumeRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/queue/resume",
  tags: ["Admin"],
  summary: "Let held-back background jobs start again",
  responses: {
    200: {
      description: "Waiting jobs start again",
      content: { "application/json": { schema: z.object({ isPaused: z.literal(false) }) } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    502: {
      description: "The media service could not be reached",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminQueueRunNowRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/queue/jobs/{jobId}/run-now",
  tags: ["Admin"],
  summary: "Start one waiting background job now, past the limit and any pause",
  request: {
    params: z.object({ jobId: z.coerce.number().int().positive() }),
  },
  responses: {
    202: {
      description: "The job was told to start",
      content: { "application/json": { schema: z.object({ jobId: z.number() }) } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "No such job is waiting",
      content: { "application/json": { schema: AdminError } },
    },
    502: {
      description: "The media service could not be reached",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const AdminJobTriggerSchema = z
  .object({
    id: z.string(),
    trigger: ScheduleTriggerSchema,
  })
  .openapi("AdminJobTrigger");

const AdminJobScheduleSchema = z
  .object({
    kind: z.string(),
    triggers: z.array(AdminJobTriggerSchema),
  })
  .openapi("AdminJobSchedule");

const adminJobSchedulesRoute = createRoute({
  method: "get",
  path: "/api/admin/jobs/schedules",
  tags: ["Admin"],
  summary: "List what makes each job run on its own",
  responses: {
    200: {
      description: "Every job and its triggers",
      content: {
        "application/json": {
          schema: z.object({
            schedules: z.array(AdminJobScheduleSchema),
            timezone: z.string().openapi({
              description:
                "The IANA zone a clock trigger is read in. A time without its zone is ambiguous, and reading it as UTC is what this reports so an operator need not guess.",
              example: "Europe/London",
            }),
          }),
        },
      },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const AdminAddTriggerRequestSchema = z
  .object({ trigger: ScheduleTriggerSchema })
  .openapi("AdminAddTriggerRequest");

const adminAddJobTriggerRoute = createRoute({
  method: "post",
  path: "/api/admin/jobs/{kind}/triggers",
  tags: ["Admin"],
  summary: "Add a trigger to a job",
  request: {
    params: z.object({ kind: z.string().min(1) }),
    body: { content: { "application/json": { schema: AdminAddTriggerRequestSchema } } },
  },
  responses: {
    201: {
      description: "The trigger was added",
      content: { "application/json": { schema: AdminJobTriggerSchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "No such job kind, or one that cannot be scheduled",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminRemoveJobTriggerRoute = createRoute({
  method: "delete",
  path: "/api/admin/jobs/{kind}/triggers/{triggerId}",
  tags: ["Admin"],
  summary: "Remove a trigger from a job",
  request: {
    params: z.object({ kind: z.string().min(1), triggerId: z.string().min(1) }),
  },
  responses: {
    204: { description: "The trigger was removed" },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "No such trigger",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const AdminStorageSchema = z
  .object({
    cache: z
      .object({
        previews: ArtefactUseSchema,
        trickplay: ArtefactUseSchema,
        sessions: ArtefactUseSchema,
        atMs: z.number(),
      })
      .nullable(),
    artwork: z
      .object({
        count: z.number().int().nonnegative(),
        bytes: z.number().int().nonnegative(),
        atMs: z.number().int().nonnegative(),
      })
      .nullable(),
    bookPages: z
      .object({
        count: z.number().int().nonnegative(),
        bytes: z.number().int().nonnegative(),
        atMs: z.number().int().nonnegative(),
      })
      .nullable(),
    libraryBytes: z.number().nonnegative(),
  })
  .openapi("AdminStorage");

const adminMeasureStorageRoute = createRoute({
  method: "post",
  path: "/api/admin/storage/measure",
  tags: ["Admin"],
  summary: "Count what the caches are holding, now",
  responses: {
    200: {
      description: "What the caches hold",
      content: { "application/json": { schema: AdminStorageSchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminTestHardwareRoute = createRoute({
  method: "post",
  path: "/api/admin/hardware/test",
  tags: ["Admin"],
  summary: "Try a hardware acceleration setting on a short real transcode",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.object({ accel: z.string().max(40).optional() }).openapi("HardwareTestAsked"),
        },
      },
    },
  },
  responses: {
    200: {
      description: "What the hardware did",
      content: {
        "application/json": { schema: HardwareTestReportSchema.openapi("HardwareTestReport") },
      },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    503: {
      description: "The media service could not be asked",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const AdminTranscodeDevicesSchema = z
  .object({ devices: z.array(PlacedDeviceSchema) })
  .openapi("AdminTranscodeDevices");

const adminTranscodeDevicesRoute = createRoute({
  method: "get",
  path: "/api/admin/hardware/devices",
  tags: ["Admin"],
  summary: "List the graphics devices the media service can place sessions on",
  responses: {
    200: {
      description:
        "Every device found, most preferred first, with whether it is switched on and how many streams it may take",
      content: { "application/json": { schema: AdminTranscodeDevicesSchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminLogsRoute = createRoute({
  method: "post",
  path: "/api/admin/logs",
  tags: ["Admin"],
  summary: "Read the log, filtered",
  request: {
    body: {
      content: { "application/json": { schema: LogQuerySchema } },
    },
  },
  responses: {
    200: {
      description: "The records that matched, newest first",
      content: { "application/json": { schema: LogPageSchema } },
    },
    403: {
      description: "Not allowed to read the logs",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminLogHistogramRoute = createRoute({
  method: "post",
  path: "/api/admin/logs/histogram",
  tags: ["Admin"],
  summary: "Count the log over time, by level",
  request: {
    body: { content: { "application/json": { schema: LogHistogramQuerySchema } } },
  },
  responses: {
    200: {
      description: "How many events there were at each level in each stretch of the range",
      content: { "application/json": { schema: LogHistogramSchema } },
    },
    403: {
      description: "Not allowed to read the logs",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminLogFacetsRoute = createRoute({
  method: "post",
  path: "/api/admin/logs/facets",
  tags: ["Admin"],
  summary: "Find which sources and kinds of job the log mentions most",
  request: {
    body: { content: { "application/json": { schema: LogFacetsQuerySchema } } },
  },
  responses: {
    200: {
      description: "The most common sources and job kinds among the records that matched",
      content: { "application/json": { schema: LogFacetsSchema } },
    },
    403: {
      description: "Not allowed to read the logs",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminJobHistoryRoute = createRoute({
  method: "get",
  path: "/api/admin/jobs/history",
  tags: ["Admin"],
  summary: "Read the history of job runs, filtered",
  request: {
    query: z.object({
      kind: z.string().optional(),
      status: JobRunStatusSchema.optional(),
      subject: z.string().max(64).optional(),
      search: z.string().optional(),
      sinceMs: z.coerce.number().int().nonnegative().optional(),
      untilMs: z.coerce.number().int().nonnegative().optional(),
      sort: JobRunSortSchema.optional(),
      offset: z.coerce.number().int().nonnegative().optional(),
      limit: z.coerce.number().int().positive().max(1000).optional(),
      runningFirst: z.enum(["true", "false"]).optional(),
      hidesRoutine: z.enum(["true", "false"]).optional(),
      hasIssues: z.enum(["true", "false"]).optional(),
    }),
  },
  responses: {
    200: {
      description: "The runs that matched, newest first unless another order was asked for",
      content: { "application/json": { schema: JobRunPageSchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminJobStatsRoute = createRoute({
  method: "get",
  path: "/api/admin/jobs/stats",
  tags: ["Admin"],
  summary: "Summarise how each kind of job has gone",
  request: {
    query: z.object({ sinceMs: z.coerce.number().int().nonnegative().optional() }),
  },
  responses: {
    200: {
      description:
        "For each kind of job that ran, how many runs, how they ended and how long they took",
      content: { "application/json": { schema: JobStatsSchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminJobRunRoute = createRoute({
  method: "get",
  path: "/api/admin/jobs/history/{jobRunId}",
  tags: ["Admin"],
  summary: "Read one job run",
  request: {
    params: z.object({ jobRunId: z.string().min(1) }),
  },
  responses: {
    200: {
      description: "The run",
      content: { "application/json": { schema: JobRunRecordSchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
    404: {
      description: "No such run, or it has been forgotten",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminJobHistoryIssuesRoute = createRoute({
  method: "get",
  path: "/api/admin/jobs/history/{jobRunId}/issues",
  tags: ["Admin"],
  summary: "Read the per-item issues one job run accumulated",
  request: {
    params: z.object({ jobRunId: z.string().min(1) }),
  },
  responses: {
    200: {
      description: "The issues that run recorded",
      content: { "application/json": { schema: z.array(JobRunIssueSchema) } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

const adminMonitorHistoryRoute = createRoute({
  method: "get",
  path: "/api/admin/monitor/history",
  tags: ["Admin"],
  summary: "Read a range of server load history",
  request: {
    query: z.object({ range: ResourceSampleRangeSchema.optional() }),
  },
  responses: {
    200: {
      description: "The samples across that range, oldest first",
      content: { "application/json": { schema: ResourceSampleHistorySchema } },
    },
    403: {
      description: "Not an administrator",
      content: { "application/json": { schema: AdminError } },
    },
  },
});

export {
  adminLogsRoute,
  adminLogHistogramRoute,
  adminLogFacetsRoute,
  adminJobStatsRoute,
  adminJobRunRoute,
  searchCatalogueRoute,
  adminOverviewRoute,
  adminMeasureStorageRoute,
  adminTestHardwareRoute,
  adminTranscodeDevicesRoute,
  adminSettingsRoute,
  adminSessionsRoute,
  adminWatchHistoryRoute,
  adminStopSessionRoute,
  adminPauseSessionRoute,
  adminMessageSessionRoute,
  adminResumeSessionRoute,
  adminJobDefinitionsRoute,
  adminRunJobRoute,
  adminCancelJobRoute,
  adminPauseJobRoute,
  adminResumeJobRoute,
  adminQueueConcurrencyRoute,
  adminQueuePauseRoute,
  adminQueueResumeRoute,
  adminQueueRunNowRoute,
  adminJobSchedulesRoute,
  adminAddJobTriggerRoute,
  adminRemoveJobTriggerRoute,
  adminJobHistoryRoute,
  adminJobHistoryIssuesRoute,
  adminMonitorHistoryRoute,
};
