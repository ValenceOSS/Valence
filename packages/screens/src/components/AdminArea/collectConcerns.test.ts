import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import type { RequestsSolver, RequestsVpn } from "@ValenceContracts/schemas/Requests";
import { describe, expect, it } from "vitest";
import { NO_WORK, SOLVER_NOT_USED } from "@ValenceContracts/schemas/Requests";
import { collectConcerns } from "./collectConcerns";
import type { JobRunPage } from "@ValenceContracts/schemas/JobRun";
import type { ActiveSession, AdminOverview, Job, Monitor } from "@ValenceClient/admin/fetchAdmin";
import type { PlaybackPlan, Reason } from "@ValenceContracts/schemas/PlaybackPlan";
import type { Library } from "@ValenceContracts/schemas/Library";

const healthyOverview = (overrides: Partial<AdminOverview> = {}): AdminOverview => ({
  users: [],
  settings: {
    hasCatalogueKey: true,
    hasAudioDbKey: false,
    hasOmdbKey: false,
    hasFanartKey: false,
    cookieSecure: true,
    hardwareAccel: "",
    spreadAcrossDevices: false,
    hardwareDevices: [],
    whenDevicesFull: "software" as const,
    previewQuality: "high" as const,
    usesKeyframeThumbnails: false,
    showsProfilesBeforeSignIn: false,
    fetchesCatalogueTrailers: false,
    playsCatalogueTrailers: false,
    usesShortSegments: true,
    playsEpisodesGapless: true,
    fetchesMusicDetails: false,
    requestReleaseTypes: ["album"],
    controlsConnectedApps: false,
    findsFaces: false,
    findsSongs: false,
    certificationRegion: "GB",
    keepsDownloadsForDays: 14,
    hiddenAlerts: [],
    telemetryEnabled: true,
    usesPushRelay: false,
    isTelemetryOffByEnvironment: false,
    trustedOrigins: [],
    configuredOrigins: [],
  },
  transcoder: {
    isReachable: true,
    address: "unix:/tmp/valence-transcoder.sock",
    ffmpegVersion: "7.1",
    ffmpegSupported: true,
    hardwareAccels: [],
    concurrentRenders: 0,
    toneMapping: "unavailable" as const,
    hardwareToneMaps: [],
    unreadableLibraries: [],
    chains: [],
  },
  hardware: null,
  library: { itemCount: 10, libraryCount: 1, bytes: 0 },
  artwork: null,
  bookPages: null,
  jobs: { stalled: [] },
  playback: { stoppedLastDay: 0 },
  ...overrides,
});

const healthyMonitor = (
  jobs: Job[] = [],
  memory: { used: number; total: number } = { used: 1, total: 10 },
): Monitor => ({
  resources: {
    atMs: 0,
    systemCpuPercent: 0,
    systemMemoryUsedBytes: memory.used,
    systemMemoryTotalBytes: memory.total,
    cpuCount: 4,
    cpuPercents: [],
    cpuSpeedsMhz: [],
    serviceCpuPercent: 0,
    serviceMemoryBytes: 0,
    children: [],
    deploymentMemory: null,
    apiMemoryBytes: null,
    requestsMemoryBytes: null,
    deploymentCpuPercent: null,
    apiCpuPercent: null,
    requestsCpuPercent: null,
    loadAverage: 0,
    disks: [],
    drives: [],
    graphics: null,
    network: null,
    streamedBytesPerSecond: null,
    graphicsNotes: [],
    artefacts: null,
  },
  queue: { concurrency: 1, paused: false, queued: 0, running: 0, jobs },
  sessions: 0,
  logs: [],
  cache: null,
});

const library = (overrides: Partial<Library> = {}): Library => ({
  id: "lib_1",
  name: "Films",
  kind: "movies",
  path: "/media/films",
  itemCount: 10,
  lastScannedAt: "2026-08-11T00:00:00.000Z",
  ...overrides,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
});

const failedJob = (message: string | null = null): Job => ({
  id: 1,
  kind: "library.scan",
  subject: "Films",
  state: "failed",
  queuedAtMs: 0,
  startedAtMs: 0,
  finishedAtMs: 1,
  correlationId: null,
  stoppedBecause: null,
  failure: message === null ? null : { message, chain: [] },
});

const failedRuns = (total: number, errorMessage: string | null = null): JobRunPage => ({
  total,
  records: [
    {
      id: "run-1",
      kind: "library.scan",
      status: "failed",
      subject: "Films",
      startedAtMs: 0,
      finishedAtMs: 1,
      progress: null,
      errorMessage: errorMessage === null ? null : verbatimMessage(errorMessage),
      createdAtMs: 0,
    },
  ],
});

const reason: Reason = {
  code: "ClientSupportsSource",
  detail: verbatimMessage("Client declares support"),
};

const PLAN: PlaybackPlan = {
  mediaId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  container: { kind: "passthrough", reason },
  video: { kind: "passthrough", reason },
  audio: { kind: "passthrough", streamIndex: 1, reason },
  subtitles: { kind: "none", reason },
};

const streaming = (bufferedAheadSeconds: number, isPlaying = true): ActiveSession => ({
  clientId: "cli_1",
  accountId: "acc_1",
  profileId: "prf_1",
  profileName: "Dan",
  isGuest: false,
  guestOf: null,
  fromServer: null,
  deviceLabel: "Chrome on macOS",
  device: null,
  client: null,
  identity: null,
  userAgent: null,
  clientKind: "browser" as const,
  connectedAt: 0,
  streams: null,
  playback: {
    mediaId: "med_1",
    mediaTitle: "Arrival",
    seriesTitle: null,
    seasonNumber: null,
    episodeNumber: null,
    hasPoster: false,
    hasBackdrop: false,
    mode: "transcode",
    plan: PLAN,
    reuse: null,
    hardware: null,
    isPlaying,
    pausedByAdmin: false,
    startedAt: 0,
    health: {
      positionSeconds: 10,
      durationSeconds: 7200,
      bufferedAheadSeconds,
      presentedWidth: 1920,
      presentedHeight: 1080,
    },
  },
  listening: null,
  bookListening: null,
  reading: null,
  controlledFrom: null,
  remoteFor: null,
});

const healthy = {
  overview: healthyOverview(),
  monitor: healthyMonitor(),
  libraries: [library()],
};

describe("collectConcerns", () => {
  it("says nothing about a server with nothing wrong", () => {
    expect(collectConcerns(healthy)).toEqual([]);
  });

  it("says nothing before anything has loaded, rather than reporting faults", () => {
    expect(collectConcerns({ overview: null, monitor: null, libraries: [] })).toEqual([]);
  });

  describe("what is broken", () => {
    it("reports an unreachable media service", () => {
      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({
          transcoder: {
            isReachable: false,
            address: "unix:/tmp/valence-transcoder.sock",
            ffmpegVersion: null,
            ffmpegSupported: true,
            hardwareAccels: [],
            concurrentRenders: 0,
            toneMapping: "unavailable" as const,
            hardwareToneMaps: [],
            unreadableLibraries: [],
            chains: [],
          },
        }),
      });

      expect(concerns.map((concern) => concern.id)).toContain("transcoder");
      expect(concerns[0]?.tone).toBe("broken");
    });

    it("says where the media service was looked for", () => {
      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({
          transcoder: {
            isReachable: false,
            address: "unix:/tmp/valence-transcoder.sock",
            ffmpegVersion: null,
            ffmpegSupported: true,
            hardwareAccels: [],
            concurrentRenders: 0,
            toneMapping: "unavailable" as const,
            hardwareToneMaps: [],
            unreadableLibraries: [],
            chains: [],
          },
        }),
      });

      expect(concerns[0]?.detail).toContain("unix:/tmp/valence-transcoder.sock");
    });

    it("says only what it knows when the address was not reported", () => {
      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({
          transcoder: {
            isReachable: false,
            address: "",
            ffmpegVersion: null,
            ffmpegSupported: true,
            hardwareAccels: [],
            concurrentRenders: 0,
            toneMapping: "unavailable" as const,
            hardwareToneMaps: [],
            unreadableLibraries: [],
            chains: [],
          },
        }),
      });

      expect(concerns[0]?.detail).toBe(
        "Anything that needs transcoding won’t play until it’s reachable again.",
      );
    });

    it("reports a job that failed in the last day", () => {
      const concerns = collectConcerns({ ...healthy, recentFailures: failedRuns(1) });

      expect(concerns[0]?.title).toBe("A job failed in the last 24 hours");
    });

    it("counts several rather than listing them", () => {
      const concerns = collectConcerns({ ...healthy, recentFailures: failedRuns(2) });

      expect(concerns[0]?.title).toBe("2 jobs failed in the last 24 hours");
    });

    it("carries why the latest failed, when the job said", () => {
      const concerns = collectConcerns({
        ...healthy,
        recentFailures: failedRuns(3, "no such path"),
      });

      expect(concerns[0]?.detail).toBe("no such path");
    });

    it("opens the job history filtered to exactly the failures it counted", () => {
      const concerns = collectConcerns({ ...healthy, recentFailures: failedRuns(1) });

      expect(concerns[0]?.panel).toBe("jobs");
      expect(concerns[0]?.search).toEqual({ view: "jobs", rstatus: "failed", range: "24h" });
    });

    it("says nothing about work the media service dropped, which no list of runs holds", () => {
      expect(
        collectConcerns({ ...healthy, monitor: healthyMonitor([failedJob()]) }).map(
          (concern) => concern.id,
        ),
      ).not.toContain("failed-jobs");
    });
  });

  describe("libraries the media service may not read", () => {
    const unreadable = (libraries: { name: string; path: string }[]) =>
      collectConcerns({
        ...healthy,
        overview: healthyOverview({
          transcoder: { ...healthyOverview().transcoder, unreadableLibraries: libraries },
        }),
      }).find((concern) => concern.id === "unreadable-libraries");

    it("names the library and its folder, and says which setting lets it be read", () => {
      expect(unreadable([{ name: "Music", path: "/music" }])).toMatchObject({
        tone: "broken",
        title: "Nothing in Music can be played",
        detail:
          "The media service isn’t allowed to read /music. Add the folder to VALENCE_MEDIA_ROOTS where the media service runs, then restart it.",
        panel: "libraries",
      });
    });

    it("counts several, listing each with its folder", () => {
      const concern = unreadable([
        { name: "Music", path: "/music" },
        { name: "Films", path: "/movies" },
      ]);

      expect(concern?.title).toBe("Nothing in 2 libraries can be played");
      expect(concern?.items?.map((item) => item.name)).toEqual([
        "Music · /music",
        "Films · /movies",
      ]);
    });

    it("says nothing where every library can be read", () => {
      expect(unreadable([])).toBeUndefined();
    });
  });

  describe("playback that stopped with an error", () => {
    it("says how often playback stopped in the last day, and opens the log on those reports", () => {
      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({ playback: { stoppedLastDay: 3 } }),
      });
      const stopped = concerns.find((concern) => concern.id === "playback-problems");

      expect(stopped).toMatchObject({
        tone: "attention",
        title: "Playback stopped with an error 3 times in the last 24 hours",
        search: { view: "logs", q: "Playback stopped", range: "24h" },
        help: "https://docs.getvalence.app/use/playback-errors",
      });
    });

    it("says nothing when nothing stopped", () => {
      expect(collectConcerns(healthy).map((concern) => concern.id)).not.toContain(
        "playback-problems",
      );
    });
  });

  describe("what needs a person", () => {
    const onOldFfmpeg = (version: string | null) =>
      healthyOverview({
        transcoder: {
          isReachable: true,
          address: "unix:/tmp/valence-transcoder.sock",
          ffmpegVersion: version,
          ffmpegSupported: false,
          hardwareAccels: [],
          concurrentRenders: 0,
          toneMapping: "unavailable" as const,
          hardwareToneMaps: [],
          unreadableLibraries: [],
          chains: [],
        },
      });

    it("reports an FFmpeg older than Valence supports", () => {
      const concerns = collectConcerns({ ...healthy, overview: onOldFfmpeg("5.1.9") });

      expect(concerns.map((concern) => concern.id)).toContain("ffmpeg-version");
    });

    it("names the version, since that is what somebody has to act on", () => {
      const concerns = collectConcerns({ ...healthy, overview: onOldFfmpeg("5.1.9") });

      expect(concerns.find((concern) => concern.id === "ffmpeg-version")?.detail).toContain(
        "5.1.9",
      );
    });

    it("says it needs a person rather than that it is broken, because playback still works", () => {
      const concerns = collectConcerns({ ...healthy, overview: onOldFfmpeg("5.1.9") });

      expect(concerns.find((concern) => concern.id === "ffmpeg-version")?.tone).toBe("attention");
    });

    it("says nothing about a version it could not read", () => {
      const concerns = collectConcerns({ ...healthy, overview: onOldFfmpeg(null) });

      expect(concerns.find((concern) => concern.id === "ffmpeg-version")?.detail).not.toContain(
        "null",
      );
    });

    it("stays quiet about a supported version", () => {
      const concerns = collectConcerns(healthy);

      expect(concerns.map((concern) => concern.id)).not.toContain("ffmpeg-version");
    });

    it("stays quiet when the service cannot be reached at all", () => {
      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({
          transcoder: {
            isReachable: false,
            address: "",
            ffmpegVersion: null,
            ffmpegSupported: false,
            hardwareAccels: [],
            concurrentRenders: 0,
            toneMapping: "unavailable" as const,
            hardwareToneMaps: [],
            unreadableLibraries: [],
            chains: [],
          },
        }),
      });

      expect(concerns.map((concern) => concern.id)).not.toContain("ffmpeg-version");
    });

    it("reports a library that has never been scanned, by name", () => {
      const concerns = collectConcerns({
        ...healthy,
        libraries: [library({ lastScannedAt: null })],
      });

      expect(concerns[0]?.title).toBe("Films has never been scanned");
    });

    it("counts several rather than naming them all", () => {
      const concerns = collectConcerns({
        ...healthy,
        libraries: [
          library({ lastScannedAt: null }),
          library({ id: "lib_2", name: "Shows", lastScannedAt: null }),
        ],
      });

      expect(concerns[0]?.title).toBe("2 libraries have never been scanned");
    });

    it("says nothing about a library that has been scanned", () => {
      expect(collectConcerns(healthy)).toEqual([]);
    });

    it("reports a kind of job that has never once succeeded", () => {
      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({
          jobs: {
            stalled: [
              {
                kind: "library.scan.scheduled",
                label: verbatimMessage("Scan for changes"),
                failures: 457,
                everSucceeded: false,
                reason: verbatimMessage("Cannot read properties of null (reading 'libraryId')"),
              },
            ],
          },
        }),
      });

      const stalled = concerns.find((concern) => concern.id === "stalled-jobs");

      expect(stalled?.title).toBe("Scan for changes has never succeeded");
      expect(stalled?.tone).toBe("broken");
      expect(stalled?.panel).toBe("jobs");
    });

    it("tells a job that has stopped working from one that never worked", () => {
      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({
          jobs: {
            stalled: [
              {
                kind: "server.checkDiskSpace",
                label: verbatimMessage("Check disk space"),
                failures: 12,
                everSucceeded: true,
                reason: verbatimMessage("the disk is gone"),
              },
            ],
          },
        }),
      });

      expect(concerns.find((concern) => concern.id === "stalled-jobs")?.title).toBe(
        "Check disk space fails every time it runs",
      );
    });

    it("counts them rather than listing every stalled kind", () => {
      const stall = (kind: string, label: string) => ({
        kind,
        label: verbatimMessage(label),
        failures: 3,
        everSucceeded: false,
        reason: verbatimMessage("no"),
      });

      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({
          jobs: {
            stalled: [
              stall("server.checkDiskSpace", "Check disk space"),
              stall("server.checkTranscoder", "Check the transcoder"),
            ],
          },
        }),
      });

      expect(concerns.find((concern) => concern.id === "stalled-jobs")?.title).toBe(
        "2 kinds of job fail every time they run",
      );
    });

    it("says nothing about jobs while every kind still works", () => {
      expect(
        collectConcerns(healthy).find((concern) => concern.id === "stalled-jobs"),
      ).toBeUndefined();
    });

    it("reports memory that is nearly full", () => {
      const concerns = collectConcerns({
        ...healthy,
        monitor: healthyMonitor([], { used: 99, total: 100 }),
      });

      expect(concerns.map((concern) => concern.id)).toContain("memory");
    });

    it("stays quiet about a server merely running warm", () => {
      const concerns = collectConcerns({
        ...healthy,
        monitor: healthyMonitor([], { used: 80, total: 100 }),
      });

      expect(concerns).toEqual([]);
    });

    it("measures a container against what it is allowed rather than the host", () => {
      const monitor = healthyMonitor([], { used: 4, total: 100 });

      const concerns = collectConcerns({
        ...healthy,
        monitor: {
          ...monitor,
          resources: {
            ...monitor.resources,
            deploymentMemory: { usedBytes: 99, limitBytes: 100 },
          },
        },
      });

      expect(concerns.map((concern) => concern.title)).toContain(
        "Valence is nearly at its memory limit",
      );
    });

    it("stays quiet about a container with room left, however busy the host is", () => {
      const monitor = healthyMonitor([], { used: 99, total: 100 });

      const concerns = collectConcerns({
        ...healthy,
        monitor: {
          ...monitor,
          resources: {
            ...monitor.resources,
            deploymentMemory: { usedBytes: 10, limitBytes: 100 },
          },
        },
      });

      expect(concerns).toEqual([]);
    });

    it("does not divide by a memory total it does not have", () => {
      const concerns = collectConcerns({
        ...healthy,
        monitor: healthyMonitor([], { used: 0, total: 0 }),
      });

      expect(concerns).toEqual([]);
    });
  });

  describe("what is not set up yet", () => {
    it("reports having no libraries at all", () => {
      const concerns = collectConcerns({ ...healthy, libraries: [] });

      expect(concerns.map((concern) => concern.id)).toContain("no-libraries");
    });

    it("says nothing of the libraries before they have been read", () => {
      const concerns = collectConcerns({ ...healthy, libraries: null });

      expect(concerns.map((concern) => concern.id)).not.toContain("no-libraries");
    });

    it("reports a missing catalogue key", () => {
      const concerns = collectConcerns({
        ...healthy,
        overview: healthyOverview({
          settings: {
            hasCatalogueKey: false,
            hasAudioDbKey: false,
            hasOmdbKey: false,
            hasFanartKey: false,
            cookieSecure: true,
            hardwareAccel: "",
            spreadAcrossDevices: false,
            hardwareDevices: [],
            whenDevicesFull: "software" as const,
            previewQuality: "high" as const,
            usesKeyframeThumbnails: false,
            showsProfilesBeforeSignIn: false,
            fetchesCatalogueTrailers: false,
            playsCatalogueTrailers: false,
            usesShortSegments: true,
            playsEpisodesGapless: true,
            fetchesMusicDetails: false,
            requestReleaseTypes: ["album"],
            controlsConnectedApps: false,
            findsFaces: false,
            findsSongs: false,
            certificationRegion: "GB",
            keepsDownloadsForDays: 14,
            hiddenAlerts: [],
            telemetryEnabled: true,
            usesPushRelay: false,
            isTelemetryOffByEnvironment: false,
            trustedOrigins: [],
            configuredOrigins: [],
          },
        }),
      });

      expect(concerns.map((concern) => concern.id)).toContain("no-catalogue-key");
    });

    it("reports a MusicBrainz server of the admin’s own that cannot be reached, saying what happens meanwhile", () => {
      const settings = healthyOverview().settings;
      const concernFor = (fallsBack: boolean, musicBrainzIsReachable: boolean | null) =>
        collectConcerns({
          ...healthy,
          overview: healthyOverview({
            settings: {
              ...settings,
              musicBrainz: { address: "http://mb:5000", fallsBack },
              musicBrainzIsReachable,
            },
          }),
        }).find((concern) => concern.id === "musicbrainz");

      expect(concernFor(true, false)).toMatchObject({
        title: "Your MusicBrainz server can't be reached",
        detail: "Music is looked up on musicbrainz.org, at its usual pace, until it answers again.",
        panel: "settings",
      });
      expect(concernFor(false, false)?.detail).toBe(
        "Music pages can't look anything up until it answers again, because musicbrainz.org may not be asked instead.",
      );
      expect(concernFor(true, true)).toBeUndefined();
      expect(concernFor(true, null)).toBeUndefined();
    });
  });

  describe("the graphics encoder", () => {
    it("reports an encoder that has stayed at full stretch", () => {
      const concerns = collectConcerns({
        ...healthy,
        encoderHistory: Array.from({ length: 15 }, () => 96),
      });

      expect(concerns.map((concern) => concern.id)).toContain("encoder");
    });

    it("says nothing about one busy moment", () => {
      const concerns = collectConcerns({ ...healthy, encoderHistory: [100, 100, 100] });

      expect(concerns).toEqual([]);
    });

    it("stays quiet when a reading in the run dipped", () => {
      const concerns = collectConcerns({
        ...healthy,
        encoderHistory: [...Array.from({ length: 14 }, () => 96), 20],
      });

      expect(concerns).toEqual([]);
    });

    it("says nothing at all on a machine whose encoder cannot be read", () => {
      const concerns = collectConcerns({ ...healthy, encoderHistory: [] });

      expect(concerns).toEqual([]);
    });

    it("says what happens next, which is the part worth acting on", () => {
      const concerns = collectConcerns({
        ...healthy,
        encoderHistory: Array.from({ length: 15 }, () => 96),
      });

      expect(concerns.find((concern) => concern.id === "encoder")?.detail).toContain(
        "the next transcode will run on the CPU",
      );
    });
  });

  describe("the library disk", () => {
    const onDisk = (totalBytes: number, availableBytes: number): Monitor => {
      const monitor = healthyMonitor();
      monitor.resources.disks = [
        { mountPoint: "/media", device: null, totalBytes, availableBytes },
      ];

      return monitor;
    };

    it("says nothing about a disk with room on it", () => {
      expect(collectConcerns({ ...healthy, monitor: onDisk(1000, 500) })).toEqual([]);
    });

    it("reports one that is nearly full", () => {
      const concerns = collectConcerns({ ...healthy, monitor: onDisk(1000, 10) });

      expect(concerns.map((concern) => concern.id)).toContain("disk");
    });

    it("says how much is left and where, since that is what somebody acts on", () => {
      const concerns = collectConcerns({ ...healthy, monitor: onDisk(1000, 10) });

      expect(concerns.find((concern) => concern.id === "disk")?.detail).toContain(
        "10 B left on /media",
      );
    });

    it("reports a ZFS dataset a quota holds nearly full, whatever room its pool has", () => {
      const monitor = healthyMonitor();
      monitor.resources.disks = [
        { mountPoint: "/media", device: "tank/media", totalBytes: 1000, availableBytes: 10 },
        { mountPoint: "/config", device: "tank/apps", totalBytes: 5100, availableBytes: 5000 },
      ];

      expect(collectConcerns({ ...healthy, monitor }).map((concern) => concern.id)).toContain(
        "disk",
      );
    });

    it("reports a quota-held dataset in a pool behind another library dataset with room", () => {
      const monitor = healthyMonitor();
      monitor.resources.disks = [
        { mountPoint: "/media", device: "tank/media", totalBytes: 5100, availableBytes: 5000 },
        { mountPoint: "/shows", device: "tank/shows", totalBytes: 1000, availableBytes: 10 },
      ];

      expect(
        collectConcerns({
          ...healthy,
          monitor,
          libraries: [library(), library({ id: "lib_2", path: "/shows" })],
        }).map((concern) => concern.id),
      ).toContain("disk");
    });

    it("reports a library filesystem nearly full though another has fewer bytes left", () => {
      const monitor = healthyMonitor();
      monitor.resources.disks = [
        { mountPoint: "/media", device: null, totalBytes: 100, availableBytes: 20 },
        { mountPoint: "/shows", device: null, totalBytes: 1000, availableBytes: 30 },
      ];
      const concerns = collectConcerns({
        ...healthy,
        monitor,
        libraries: [library(), library({ id: "lib_2", path: "/shows" })],
      });

      expect(concerns.find((concern) => concern.id === "disk")?.detail).toContain(
        "30 B left on /shows",
      );
    });

    it("stays quiet about a full disk no library is on", () => {
      const monitor = healthyMonitor();
      monitor.resources.disks = [
        { mountPoint: "/backup", device: null, totalBytes: 1000, availableBytes: 1 },
      ];

      expect(collectConcerns({ ...healthy, monitor })).toEqual([]);
    });
  });

  describe("the processor", () => {
    it("says nothing about one busy moment", () => {
      const concerns = collectConcerns({ ...healthy, history: [100, 100, 100] });

      expect(concerns).toEqual([]);
    });

    it("reports load that has not let up", () => {
      const concerns = collectConcerns({
        ...healthy,
        history: Array.from({ length: 15 }, () => 95),
      });

      expect(concerns.map((concern) => concern.id)).toContain("cpu");
    });

    it("stays quiet when one reading in the run dipped", () => {
      const concerns = collectConcerns({
        ...healthy,
        history: [...Array.from({ length: 14 }, () => 95), 40],
      });

      expect(concerns).toEqual([]);
    });

    it("says so when the load is Valence doing its own work", () => {
      const monitor = healthyMonitor();
      monitor.resources.children = [{ pid: 1, cpuPercent: 380, memoryBytes: 0 }];

      const concerns = collectConcerns({
        ...healthy,
        monitor,
        history: Array.from({ length: 15 }, () => 95),
      });

      expect(concerns.find((concern) => concern.id === "cpu")?.detail).toContain(
        "Valence is using 95% of the CPU, so this load is its own",
      );
    });

    it("points elsewhere when the machine is busy and Valence is not", () => {
      const monitor = healthyMonitor();
      monitor.resources.serviceCpuPercent = 20;

      const concerns = collectConcerns({
        ...healthy,
        monitor,
        history: Array.from({ length: 15 }, () => 95),
      });

      expect(concerns.find((concern) => concern.id === "cpu")?.detail).toContain(
        "so most of this load is from other processes on the server",
      );
    });

    it("blames nobody when there is no reading to blame them with", () => {
      const concerns = collectConcerns({
        ...healthy,
        monitor: null,
        history: Array.from({ length: 15 }, () => 95),
      });

      expect(concerns.find((concern) => concern.id === "cpu")?.detail).toBe(
        "Transcoded playback may stutter until this clears.",
      );
    });
  });

  describe("streams in trouble", () => {
    it("reports one running out of buffer, by name", () => {
      const concerns = collectConcerns({ ...healthy, sessions: [streaming(0.5)] });

      expect(concerns[0]?.title).toBe("Dan’s stream is running out of buffer");
    });

    it("counts several rather than naming them all", () => {
      const concerns = collectConcerns({
        ...healthy,
        sessions: [streaming(0.5), streaming(1)],
      });

      expect(concerns[0]?.title).toBe("2 streams are running out of buffer");
    });

    it("says nothing about a stream with buffer in hand", () => {
      expect(collectConcerns({ ...healthy, sessions: [streaming(30)] })).toEqual([]);
    });

    it("says nothing about a paused stream, which is not starving", () => {
      expect(collectConcerns({ ...healthy, sessions: [streaming(0, false)] })).toEqual([]);
    });
  });

  it("puts what is broken above what merely needs doing", () => {
    const concerns = collectConcerns({
      overview: healthyOverview({
        settings: {
          hasCatalogueKey: false,
          hasAudioDbKey: false,
          hasOmdbKey: false,
          hasFanartKey: false,
          cookieSecure: true,
          hardwareAccel: "",
          spreadAcrossDevices: false,
          hardwareDevices: [],
          whenDevicesFull: "software" as const,
          previewQuality: "high" as const,
          usesKeyframeThumbnails: false,
          showsProfilesBeforeSignIn: false,
          fetchesCatalogueTrailers: false,
          playsCatalogueTrailers: false,
          usesShortSegments: true,
          playsEpisodesGapless: true,
          fetchesMusicDetails: false,
          requestReleaseTypes: ["album"],
          controlsConnectedApps: false,
          findsFaces: false,
          findsSongs: false,
          certificationRegion: "GB",
          keepsDownloadsForDays: 14,
          hiddenAlerts: [],
          telemetryEnabled: true,
          usesPushRelay: false,
          isTelemetryOffByEnvironment: false,
          trustedOrigins: [],
          configuredOrigins: [],
        },
      }),
      monitor: healthyMonitor([], { used: 99, total: 100 }),
      recentFailures: failedRuns(1),
      libraries: [library({ lastScannedAt: null })],
    });

    expect(concerns.map((concern) => concern.tone)).toEqual([
      "broken",
      "attention",
      "attention",
      "setup",
    ]);
  });

  it("says so where rendered artefacts are being written somewhere they will not survive", () => {
    const monitor = healthyMonitor();

    const concerns = collectConcerns({
      overview: healthyOverview(),
      monitor: {
        ...monitor,
        resources: {
          ...monitor.resources,
          artefacts: { root: "/transcodes", survivesRestart: false },
        },
      },
      libraries: [library()],
    });

    const artefacts = concerns.find((concern) => concern.id === "artefacts");

    expect(artefacts?.title).toBe("Previews and thumbnails won’t be saved");
    expect(artefacts?.detail).toContain("/transcodes");
    expect(artefacts?.detail).toContain("VALENCE_ARTEFACT_DIR");
  });

  it("says nothing where rendered artefacts are on a volume that keeps them", () => {
    const monitor = healthyMonitor();

    const concerns = collectConcerns({
      overview: healthyOverview(),
      monitor: {
        ...monitor,
        resources: {
          ...monitor.resources,
          artefacts: { root: "/cache/artefacts", survivesRestart: true },
        },
      },
      libraries: [library()],
    });

    expect(concerns.find((concern) => concern.id === "artefacts")).toBeUndefined();
  });

  it("says nothing about durability on a machine that does not publish its mounts", () => {
    const concerns = collectConcerns({
      overview: healthyOverview(),
      monitor: healthyMonitor(),
      libraries: [library()],
    });

    expect(concerns.find((concern) => concern.id === "artefacts")).toBeUndefined();
  });

  describe("the requests service", () => {
    const aVpn = (isUp: boolean | null, problem: string | null = null): RequestsVpn => ({
      isConfigured: isUp !== null,
      isUp,
      publicAddress: null,
      country: null,
      checkedAt: null,
      problem: problem === null ? null : verbatimMessage(problem),
      problemCode: problem === null ? null : "VpnKeyRefused",
    });

    const answering = (vpn: ReturnType<typeof aVpn>, solver: RequestsSolver = SOLVER_NOT_USED) => ({
      address: "http://requests:8421",
      isReachable: true,
      problem: null,
      problemCode: null,
      checkedAt: "2026-09-19T12:00:00.000Z",
      status: { version: "0.4.0", vpn, indexers: { total: 0, enabled: 0, failing: [] }, solver },
      work: NO_WORK,
    });

    it("says so when the service stopped answering, and where it was looked for", () => {
      const concerns = collectConcerns({
        ...healthy,
        requests: {
          address: "http://requests:8421",
          isReachable: false,
          problem: null,
          problemCode: null,
          checkedAt: "2026-09-19T12:00:00.000Z",
          status: null,
          work: NO_WORK,
        },
      });

      expect(concerns).toEqual([
        expect.objectContaining({ id: "requests", tone: "broken", panel: "requests" }),
      ]);
      expect(concerns[0]?.detail).toContain("http://requests:8421");
      expect(concerns[0]?.help).toBe(
        "https://docs.getvalence.app/install/requesting#the-requests-service-cannot-be-reached",
      );
    });

    it("says nothing before the server has checked on it", () => {
      expect(
        collectConcerns({
          ...healthy,
          requests: {
            address: "http://requests:8421",
            isReachable: false,
            problem: null,
            problemCode: null,
            checkedAt: null,
            status: null,
            work: NO_WORK,
          },
        }),
      ).toEqual([]);
    });

    it("says why when the VPN is down", () => {
      const concerns = collectConcerns({
        ...healthy,
        requests: answering(aVpn(false, "The VPN tunnel is stopped")),
      });

      expect(concerns).toEqual([
        expect.objectContaining({ id: "requests-vpn", detail: "The VPN tunnel is stopped" }),
      ]);
      expect(concerns[0]?.help).toBe(
        "https://docs.getvalence.app/install/requesting#gluetun-refuses-the-key",
      );
    });

    it("still says the VPN is down where gluetun gave no reason", () => {
      const concerns = collectConcerns({ ...healthy, requests: answering(aVpn(false)) });

      expect(concerns[0]?.detail).toBe(
        "The requests service can’t reach the VPN tunnel it downloads through.",
      );
      expect(concerns[0]?.help).toBe(
        "https://docs.getvalence.app/install/requesting#the-vpn-is-down",
      );
    });

    it("says nothing about a VPN that is up, or was never set up", () => {
      expect(collectConcerns({ ...healthy, requests: answering(aVpn(true)) })).toEqual([]);
      expect(collectConcerns({ ...healthy, requests: answering(aVpn(null)) })).toEqual([]);
    });

    it("says the Cloudflare solver will not start, and why", () => {
      const concerns = collectConcerns({
        ...healthy,
        requests: answering(aVpn(true), {
          ...SOLVER_NOT_USED,
          startProblem: verbatimMessage("No browser installed"),
        }),
      });

      expect(concerns).toEqual([
        expect.objectContaining({ id: "requests-solver", detail: "No browser installed" }),
      ]);
    });

    it("says nothing about a solver that has only failed at a site", () => {
      expect(
        collectConcerns({
          ...healthy,
          requests: answering(aVpn(true), {
            ...SOLVER_NOT_USED,
            failed: 1,
            lastFailedAt: "2026-09-19T12:00:00.000Z",
            problem: verbatimMessage("Timed out"),
          }),
        }),
      ).toEqual([]);
    });

    it("says an indexer keeps failing, and why", () => {
      const concerns = collectConcerns({
        ...healthy,
        requests: {
          ...answering(aVpn(null)),
          status: {
            version: "0.4.0",
            vpn: aVpn(null),
            indexers: {
              total: 2,
              enabled: 2,
              failing: [
                {
                  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
                  name: "Jackett",
                  problem: verbatimMessage("Timed out"),
                  problemCode: null,
                },
              ],
            },
            solver: SOLVER_NOT_USED,
          },
        },
      });

      expect(concerns).toEqual([
        {
          id: "requests-indexers",
          tone: "attention",
          title: "The indexer Jackett keeps failing",
          detail: "Timed out",
          panel: "indexers",
          help: null,
        },
      ]);
    });

    it("counts several failing indexers together", () => {
      const [concern] = collectConcerns({
        ...healthy,
        requests: {
          ...answering(aVpn(null)),
          status: {
            version: "0.4.0",
            vpn: aVpn(null),
            indexers: {
              total: 2,
              enabled: 2,
              failing: [
                {
                  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
                  name: "Jackett",
                  problem: verbatimMessage("Timed out"),
                  problemCode: null,
                },
                {
                  id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
                  name: "UsenetSite",
                  problem: verbatimMessage("Refused the key"),
                  problemCode: null,
                },
              ],
            },
            solver: SOLVER_NOT_USED,
          },
        },
      });

      expect(concern?.title).toBe("2 indexers keep failing");
      expect(concern?.detail).toBe("Jackett, UsenetSite");
      expect(concern?.items).toEqual([
        { name: "Jackett", problem: "Timed out" },
        { name: "UsenetSite", problem: "Refused the key" },
      ]);
    });

    it("says nothing about indexers while the service cannot be reached", () => {
      expect(
        collectConcerns({
          ...healthy,
          requests: {
            address: "http://requests:8421",
            isReachable: false,
            problem: null,
            problemCode: null,
            checkedAt: null,
            status: null,
            work: NO_WORK,
          },
        }),
      ).toEqual([]);
    });
  });
});
