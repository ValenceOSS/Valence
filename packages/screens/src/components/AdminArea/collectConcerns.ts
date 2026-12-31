import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { docsFor } from "@ValenceCore/functions/docsFor";
import { docsForPlaybackProblem } from "@ValenceCore/functions/docsForPlaybackProblem";
import type { ActiveSession, AdminOverview, Monitor } from "@ValenceClient/admin/fetchAdmin";
import type { Library } from "@ValenceContracts/schemas/Library";
import type { RequestsOverview } from "@ValenceContracts/schemas/Requests";
import type { JobRunPage } from "@ValenceContracts/schemas/JobRun";
import type { ObservabilitySearch } from "@ValenceClient/admin/ObservabilitySearchSchema";
import { valenceCpuShare } from "@ValenceScreens/components/AdminArea/valenceCpuShare";
import { libraryDisks } from "@ValenceScreens/components/AdminArea/libraryDisks";
import { memoryEnvelope } from "@ValenceScreens/components/AdminArea/memoryEnvelope";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { PLAYBACK_STOPPED_IN_THE_LOG } from "@ValenceContracts/constants/PLAYBACK_STOPPED_IN_THE_LOG";
import type { AdminAlert } from "@ValenceContracts/schemas/AdminAlert";
import { ALERT_TONES } from "@ValenceScreens/components/AdminArea/ALERT_TONES";
import { ALERT_THRESHOLDS } from "@ValenceScreens/components/AdminArea/ALERT_THRESHOLDS";

type ConcernTone = "broken" | "attention" | "setup";

type Concern = {
  id: AdminAlert;
  tone: ConcernTone;
  title: string;
  detail: string;
  panel: string;
  search?: ObservabilitySearch;
  help?: string | null;
  items?: { name: string; problem: string }[];
};

type CollectConcernsOptions = {
  overview: AdminOverview | null;
  monitor: Monitor | null;
  libraries: Library[] | null;
  sessions?: ActiveSession[];
  history?: number[];
  encoderHistory?: number[];
  requests?: RequestsOverview | null;
  recentFailures?: JobRunPage | null;
};

const MEMORY_PRESSURE = ALERT_THRESHOLDS.memoryShare;

const CPU_PRESSURE = ALERT_THRESHOLDS.cpuPercent;

const CPU_READINGS = ALERT_THRESHOLDS.readings;

const ENCODER_PRESSURE = ALERT_THRESHOLDS.encoderPercent;

const DISK_PRESSURE = ALERT_THRESHOLDS.diskShare;

const VALENCE_BLAME = 50;

const STARVED_SECONDS = 2;

const TONE_ORDER: Record<ConcernTone, number> = { broken: 0, attention: 1, setup: 2 };

/**
 * Gathers everything wrong with this server into one ordered list, worst first: a service that cannot
 * be reached, jobs that failed, resources under pressure, streams about to stall, and libraries
 * nobody has scanned yet. Each carries the panel it can be dealt with in, so the banner can send an
 * administrator straight there rather than describing where to look.
 *
 * @param overview - What the server reports about itself, or null before it has answered.
 * @param monitor - The live readings, or null before any have arrived.
 * @param libraries - The libraries configured, or nothing before they have been read.
 * @param sessions - What is being watched at the moment.
 * @param history - Recent processor readings, used to tell a spike from sustained load.
 * @param encoderHistory - The same for the graphics encoder.
 * @param requests - What the server last heard from the requests service, where requesting is on.
 * @param recentFailures - The job runs that failed in the last day, counted, with the latest of them.
 * @returns The concerns, broken things before things merely wanting attention.
 */
const collectConcerns = ({
  overview,
  monitor,
  libraries,
  sessions = [],
  history = [],
  encoderHistory = [],
  requests = null,
  recentFailures = null,
}: CollectConcernsOptions): Concern[] => {
  const concerns: Concern[] = [];

  if (requests !== null && requests.checkedAt !== null && !requests.isReachable) {
    const problem = translateMessageIfAny(requests.problem);

    concerns.push({
      id: "requests",
      tone: ALERT_TONES["requests"],
      title: t("screens.adminArea.collectConcerns.theRequestsServiceIsUnreachable"),
      detail:
        problem === null
          ? t("screens.adminArea.collectConcerns.nothingRequestedUntilBackLookedAt", {
              address: requests.address,
            })
          : t("screens.adminArea.collectConcerns.nothingRequestedUntilBackProblem", { problem }),
      panel: "requests",
      help: docsFor(requests.problemCode ?? "RequestsUnreachable"),
    });
  }

  const failingIndexers =
    requests?.isReachable === true ? (requests.status?.indexers.failing ?? []) : [];

  if (failingIndexers.length > 0) {
    const [first] = failingIndexers;

    concerns.push({
      id: "requests-indexers",
      tone: ALERT_TONES["requests-indexers"],
      title:
        failingIndexers.length === 1
          ? t("screens.adminArea.collectConcerns.theIndexerNameKeepsFailing", {
              name: first?.name ?? "",
            })
          : t("screens.adminArea.collectConcerns.indexersKeepFailing", {
              count: failingIndexers.length,
            }),
      detail:
        failingIndexers.length === 1
          ? (translateMessageIfAny(first?.problem) ?? "")
          : failingIndexers.map((indexer) => indexer.name).join(", "),
      panel: "indexers",
      ...(failingIndexers.length === 1
        ? {}
        : {
            items: failingIndexers.map((indexer) => ({
              name: indexer.name,
              problem: translateMessage(indexer.problem),
            })),
          }),
      help: docsFor(failingIndexers.length === 1 ? first?.problemCode : null),
    });
  }

  const vpn = requests?.status?.vpn ?? null;

  if (requests?.isReachable === true && vpn?.isConfigured === true && vpn.isUp === false) {
    concerns.push({
      id: "requests-vpn",
      tone: ALERT_TONES["requests-vpn"],
      title: t("screens.adminArea.collectConcerns.theVPNIsDown"),
      detail:
        translateMessageIfAny(vpn.problem) ??
        t("screens.adminArea.collectConcerns.theRequestsServiceCannotReachThe"),
      panel: "requests",
      help: docsFor(vpn.problemCode ?? "VpnDown"),
    });
  }

  const solver = requests?.status?.solver ?? null;

  if (requests?.isReachable === true && solver !== null && solver.startProblem !== null) {
    concerns.push({
      id: "requests-solver",
      tone: ALERT_TONES["requests-solver"],
      title: t("screens.adminArea.collectConcerns.theCloudflareSolverWillNotStart"),
      detail: translateMessage(solver.startProblem),
      panel: "requests",
      help: docsFor("CloudflareCheckFailed"),
    });
  }

  if (overview !== null && !overview.transcoder.isReachable) {
    const address = overview.transcoder.address;

    concerns.push({
      id: "transcoder",
      tone: ALERT_TONES["transcoder"],
      title: t("screens.adminArea.collectConcerns.theMediaServiceIsUnreachable"),
      detail:
        address === ""
          ? t("screens.adminArea.collectConcerns.nothingThatNeedsConvertingWillPlay2")
          : t("screens.adminArea.collectConcerns.nothingThatNeedsConvertingWillPlay", {
              address,
            }),
      panel: "activity",
    });
  }

  if (
    overview !== null &&
    overview.transcoder.isReachable &&
    !overview.transcoder.ffmpegSupported
  ) {
    const version = overview.transcoder.ffmpegVersion;

    concerns.push({
      id: "ffmpeg-version",
      tone: ALERT_TONES["ffmpeg-version"],
      title: t("screens.adminArea.collectConcerns.theMediaServiceIsRunningAn"),
      detail:
        version === null
          ? t("screens.adminArea.collectConcerns.everythingStillPlaysButTheFilters")
          : t("screens.adminArea.collectConcerns.everythingStillPlaysOnVersionBut", { version }),
      panel: "activity",
    });
  }

  const unreadable = overview?.transcoder.unreadableLibraries ?? [];

  if (unreadable.length > 0) {
    const [first] = unreadable;

    concerns.push({
      id: "unreadable-libraries",
      tone: ALERT_TONES["unreadable-libraries"],
      title:
        unreadable.length === 1
          ? t("screens.adminArea.collectConcerns.nameCannotBePlayed", { name: first?.name ?? "" })
          : t("screens.adminArea.collectConcerns.librariesCannotBePlayed", {
              count: unreadable.length,
            }),
      detail:
        unreadable.length === 1
          ? t("screens.adminArea.collectConcerns.theMediaServiceMayNotReadPath", {
              path: first?.path ?? "",
            })
          : t("screens.adminArea.collectConcerns.theMediaServiceMayNotReadThem"),
      panel: "libraries",
      ...(unreadable.length === 1
        ? {}
        : {
            items: unreadable.map((entry) => ({
              name: `${entry.name} · ${entry.path}`,
              problem: t("screens.adminArea.collectConcerns.outsideTheFoldersItMayRead"),
            })),
          }),
    });
  }

  const failed = recentFailures?.total ?? 0;

  if (failed > 0) {
    concerns.push({
      id: "failed-jobs",
      tone: ALERT_TONES["failed-jobs"],
      title:
        failed === 1
          ? t("screens.adminArea.collectConcerns.aJobFailedInTheLast")
          : t("screens.adminArea.collectConcerns.failedJobsFailedInTheLast", {
              failed: failed.toString(),
            }),
      detail:
        translateMessageIfAny(recentFailures?.records[0]?.errorMessage) ??
        t("screens.adminArea.collectConcerns.openTheListToSeeWhat"),
      panel: "jobs",
      search: { view: "jobs", rstatus: "failed", range: "24h" },
    });
  }

  const stopped = overview?.playback.stoppedLastDay ?? 0;

  if (stopped > 0) {
    concerns.push({
      id: "playback-problems",
      tone: ALERT_TONES["playback-problems"],
      title: t("screens.adminArea.collectConcerns.playbackStoppedInTheLastDay", { count: stopped }),
      detail: t("screens.adminArea.collectConcerns.openTheLogToSeeWhatStopped"),
      panel: "jobs",
      search: { view: "logs", q: PLAYBACK_STOPPED_IN_THE_LOG, range: "24h" },
      help: docsForPlaybackProblem(null),
    });
  }

  const stalled = overview?.jobs.stalled ?? [];
  const worst = stalled[0];

  if (worst !== undefined) {
    concerns.push({
      id: "stalled-jobs",
      tone: ALERT_TONES["stalled-jobs"],
      title:
        stalled.length === 1
          ? worst.everSucceeded
            ? t("screens.adminArea.collectConcerns.labelFailsEveryTimeItRuns", {
                label: translateMessage(worst.label),
              })
            : t("screens.adminArea.collectConcerns.labelHasNeverOnceSucceeded", {
                label: translateMessage(worst.label),
              })
          : t("screens.adminArea.collectConcerns.kindsOfJobFailEveryTime", {
              count: stalled.length,
            }),
      detail: t("screens.adminArea.collectConcerns.nothingOnItsScheduleHasHappened", {
        reason: translateMessage(worst.reason),
      }),
      panel: "jobs",
    });
  }

  const resources = monitor?.resources ?? null;

  const memory = memoryEnvelope(resources);

  if (memory !== null && memory.usedBytes / memory.totalBytes > MEMORY_PRESSURE) {
    concerns.push({
      id: "memory",
      tone: ALERT_TONES["memory"],
      title: memory.isLimited
        ? t("screens.adminArea.collectConcerns.valenceIsNearlyAtTheMemory")
        : t("screens.adminArea.collectConcerns.memoryIsNearlyFull"),
      detail: t("screens.adminArea.collectConcerns.convertingSeveralThingsAtOnceMay"),
      panel: "activity",
    });
  }

  const disk = libraryDisks(
    resources?.disks ?? [],
    (libraries ?? []).map((library) => library.path),
  ).find(
    (one) =>
      one.totalBytes > 0 && (one.totalBytes - one.availableBytes) / one.totalBytes > DISK_PRESSURE,
  );

  if (disk !== undefined) {
    concerns.push({
      id: "disk",
      tone: ALERT_TONES["disk"],
      title: t("screens.adminArea.collectConcerns.theLibraryDiskIsNearlyFull"),
      detail: t("screens.adminArea.collectConcerns.availableBytesLeftOnMountPointAScan", {
        availableBytes: formatBytes(disk.availableBytes),
        mountPoint: disk.mountPoint,
      }),
      panel: "libraries",
    });
  }

  const recent = history.slice(-CPU_READINGS);

  if (recent.length === CPU_READINGS && recent.every((reading) => reading > CPU_PRESSURE)) {
    const share = valenceCpuShare(resources);

    concerns.push({
      id: "cpu",
      tone: ALERT_TONES["cpu"],
      title: t("screens.adminArea.collectConcerns.theProcessorHasBeenAtFull"),
      detail:
        share === null
          ? t("screens.adminArea.collectConcerns.playbackThatNeedsConvertingMayStutter")
          : share >= VALENCE_BLAME
            ? t("screens.adminArea.collectConcerns.valenceIsUsingShareOfThe2", {
                share: share.toFixed(0),
              })
            : t("screens.adminArea.collectConcerns.valenceIsUsingShareOfThe", {
                share: share.toFixed(0),
              }),
      panel: "activity",
    });
  }

  const artefacts = monitor?.resources.artefacts ?? null;

  if (artefacts !== null && !artefacts.survivesRestart) {
    concerns.push({
      id: "artefacts",
      tone: ALERT_TONES["artefacts"],
      title: t("screens.adminArea.collectConcerns.previewsAndThumbnailsAreNotBeing"),
      detail: t("screens.adminArea.collectConcerns.theyAreBeingWrittenToRoot", {
        root: artefacts.root,
      }),
      panel: "activity",
    });
  }

  const encoderRecent = encoderHistory.slice(-CPU_READINGS);

  if (
    encoderRecent.length === CPU_READINGS &&
    encoderRecent.every((reading) => reading > ENCODER_PRESSURE)
  ) {
    concerns.push({
      id: "encoder",
      tone: ALERT_TONES["encoder"],
      title: t("screens.adminArea.collectConcerns.theGraphicsEncoderHasBeenAt"),
      detail: t("screens.adminArea.collectConcerns.theNextStreamThatNeedsConverting"),
      panel: "activity",
    });
  }

  const starved = sessions.filter(
    (session) =>
      session.playback !== null &&
      session.playback.isPlaying &&
      session.playback.health !== null &&
      session.playback.health.bufferedAheadSeconds < STARVED_SECONDS,
  );

  if (starved.length > 0) {
    const watching = starved[0]?.profileName ?? null;

    concerns.push({
      id: "starved-sessions",
      tone: ALERT_TONES["starved-sessions"],
      title:
        starved.length === 1
          ? watching === null
            ? t("screens.adminArea.collectConcerns.somebodyIsRunningOutOfBuffer")
            : t("screens.adminArea.collectConcerns.nameIsRunningOutOfBuffer", { name: watching })
          : t("screens.adminArea.collectConcerns.streamsRunningOutOfBuffer", {
              count: starved.length,
            }),
      detail: t("screens.adminArea.collectConcerns.theyAreSecondsFromStallingThe"),
      panel: "activity",
    });
  }

  const unscanned = (libraries ?? []).filter((library) => library.lastScannedAt === null);

  if (unscanned.length > 0) {
    concerns.push({
      id: "unscanned",
      tone: ALERT_TONES["unscanned"],
      title:
        unscanned.length === 1
          ? unscanned[0] === undefined
            ? t("screens.adminArea.collectConcerns.aLibraryHasNeverBeenScanned")
            : t("screens.adminArea.collectConcerns.nameHasNeverBeenScanned", {
                name: unscanned[0].name,
              })
          : t("screens.adminArea.collectConcerns.librariesNeverScanned", {
              count: unscanned.length,
            }),
      detail: t("screens.adminArea.collectConcerns.nothingInThemCanBeWatched"),
      panel: "libraries",
    });
  }

  if (overview !== null && libraries !== null && libraries.length === 0) {
    concerns.push({
      id: "no-libraries",
      tone: ALERT_TONES["no-libraries"],
      title: t("screens.adminArea.collectConcerns.thereAreNoLibrariesYet"),
      detail: t("screens.adminArea.collectConcerns.addOnePointingAtAFolder"),
      panel: "libraries",
    });
  }

  if (overview !== null && !overview.settings.hasCatalogueKey) {
    concerns.push({
      id: "no-catalogue-key",
      tone: ALERT_TONES["no-catalogue-key"],
      title: t("screens.adminArea.collectConcerns.noMetadataCatalogueKeyIsSet"),
      detail: t("screens.adminArea.collectConcerns.titlesArtworkAndYearsComeFrom"),
      panel: "settings",
    });
  }

  if (overview !== null && overview.settings.musicBrainzIsReachable === false) {
    concerns.push({
      id: "musicbrainz",
      tone: ALERT_TONES.musicbrainz,
      title: t("screens.adminArea.collectConcerns.yourMusicBrainzServerCantBeReached"),
      detail:
        overview.settings.musicBrainz?.fallsBack === false
          ? t("screens.adminArea.collectConcerns.musicCantBeLookedUpUntilItAnswers")
          : t("screens.adminArea.collectConcerns.musicIsLookedUpOnMusicBrainzOrgUntilItAnswers"),
      panel: "settings",
    });
  }

  return [...concerns].sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);
};

export { collectConcerns };
export type { Concern, ConcernTone };
