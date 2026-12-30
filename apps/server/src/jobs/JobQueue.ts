import type { Message } from '@ValenceI18n/MessageSchema';
import { z } from 'zod';
import { MediaRequestKindSchema } from '@ValenceContracts/schemas/MediaRequest';
import { LibraryPartSchema } from '@ValenceContracts/schemas/LibraryPart';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';

const SCAN_LIBRARY_JOB = 'library.scan';

const READ_AGAIN_JOB = 'library.readAgain';

const ReadAgainJobSchema = z.object({
  libraryId: z.string().uuid(),
  paths: z.array(z.string().min(1)).min(1),
  keepsMatches: z.boolean().optional(),
});

const ScanLibraryJobSchema = z.object({
  libraryId: z.string().uuid(),
  force: z.boolean().default(false),
  runId: z.string().min(1).optional(),
  runOf: z.number().int().positive().optional(),
});

const SCAN_REQUEST_FOLDER_JOB = 'requests.scanFolder';

const ScanRequestFolderJobSchema = z.object({
  libraryId: z.string().uuid(),
  folder: z.string().min(1),
  title: z.string(),
  request: z
    .object({
      id: z.string().uuid(),
      kind: MediaRequestKindSchema,
      tmdbId: z.number().int().positive().nullable().default(null),
      musicBrainzId: z.string().uuid().nullable().default(null),
    })
    .nullable()
    .default(null),
});

const REFRESH_REQUESTS_JOB = 'requests.refreshCatalogue';

const REGENERATE_PREVIEWS_JOB = 'library.regeneratePreviews';

const RegeneratePreviewsJobSchema = z.object({
  libraryId: z.string().uuid(),
  defaultAudioLanguage: z.string().nullable(),
});

const READ_CERTIFICATES_AGAIN_JOB = 'library.readCertificatesAgain';

const PRUNE_HISTORY_JOB = 'library.pruneHistory';

const FETCH_LOGOS_JOB = 'library.fetchLogos';

const FetchLogosJobSchema = z.object({
  libraryId: z.string().uuid(),
});

const REGENERATE_TRICKPLAY_JOB = 'library.regenerateTrickplay';

const RegenerateTrickplayJobSchema = z.object({
  libraryId: z.string().uuid(),
});

const DETECT_SEGMENTS_JOB = 'library.detectSegments';

const DETECTED_CREDITS_MARK = 'library.detectSegments.credits';

const READ_CHAPTERS_MARK = 'library.detectSegments.chapters';

const DetectSegmentsJobSchema = z.object({
  libraryId: z.string().uuid(),
  isChaptersOnly: z.boolean().optional(),
});

const CLEAR_LIBRARY_PARTS_JOB = 'library.clearParts';

const ClearLibraryPartsJobSchema = z.object({
  libraryId: z.string().uuid(),
  parts: z.array(LibraryPartSchema).min(1),
});

const CLEANUP_IMAGE_CACHE_JOB = 'server.cleanupImageCache';

const NARROW_ARTWORK_JOB = 'server.narrowArtwork';

const CLEANUP_ARTEFACT_CACHE_JOB = 'server.cleanupArtefactCache';

const CLEANUP_SESSIONS_JOB = 'server.cleanupSessions';

const CLEAR_OLD_DOWNLOADS_JOB = 'server.clearOldDownloads';

const PREPARE_DOWNLOAD_JOB = 'server.prepareDownload';

const PrepareDownloadJobSchema = z.object({
  downloadId: z.string().uuid(),
  subject: z.string(),
});

const CHECK_CATALOGUE_CONNECTIVITY_JOB = 'server.checkCatalogueConnectivity';

const CHECK_TRANSCODER_JOB = 'server.checkTranscoder';

const CHECK_DISK_SPACE_JOB = 'server.checkDiskSpace';

const TAKE_BACKUP_JOB = 'server.takeBackup';

const SYNC_LINKED_CATALOGUES_JOB = 'linking.syncCatalogues';

const REFRESH_LIVE_TV_JOB = 'live.refreshSources';

const CHECK_LIVE_CHANNELS_JOB = 'live.checkChannels';

const CHECK_REQUESTS_JOB = 'server.checkRequests';

const SEND_MEDIA_DIGEST_JOB = 'server.sendMediaDigest';

const SEND_TELEMETRY_JOB = 'server.sendTelemetry';

const CHECK_FOLLOWED_SERIES_JOB = 'books.checkFollowedSeries';

const READ_ANIME_IDS_JOB = 'library.readAnimeIds';

const CHECK_EDITED_METADATA_JOB = 'library.checkEditedMetadata';

const READ_LIKENESS_JOB = 'library.readLikeness';

const MEASURE_LOUDNESS_JOB = 'library.measureLoudness';

const READ_KEYFRAMES_AHEAD_JOB = 'library.readKeyframesAhead';

const DELIVER_WEBHOOK_JOB = 'webhook.deliver';

const DeliverWebhookJobSchema = z.object({
  subscriptionId: z.string().uuid(),
  payload: z.string().min(1),
});

const PRUNE_WEBHOOK_DELIVERIES_JOB = 'server.pruneWebhookDeliveries';

const RUN_PLUGIN_SCHEDULE_JOB = 'plugin.schedule';

const RunPluginScheduleJobSchema = z.object({
  pluginId: z.string().min(1).max(64),
  scheduleId: z.string().min(1).max(40),
});

const RUN_PLUGIN_JOB = 'plugin.pluginWork';

const RunPluginJobSchema = z.object({
  pluginId: z.string().min(1).max(64),
  kind: z.string().min(1).max(40),
  payload: JsonValueSchema,
  profileId: z.string().min(1).max(200).nullable(),
  subject: z.string().min(1),
});

const PRUNE_LOGS_JOB = 'server.pruneLogs';

const REFRESH_CATALOGUE_PLAYLISTS_JOB = 'music.refreshCataloguePlaylists';

const REDRAW_CHART_COVERS_JOB = 'music.redrawChartCovers';

const REBUILD_MIXES_JOB = 'music.rebuildMixes';

const FETCH_MUSIC_ARTWORK_JOB = 'music.fetchArtworkAgain';

const PRUNE_JOB_HISTORY_JOB = 'server.pruneJobHistory';

const PRUNE_RESOURCE_HISTORY_JOB = 'server.pruneResourceHistory';

const PRUNE_AUDIT_JOB = 'server.pruneAudit';

const REENCODE_JOB = 'library.reencode';

const PRE_TRANSCODE_JOB = 'library.preTranscode';

const FETCH_SUBTITLES_JOB = 'library.fetchSubtitles';

const WRITE_SUBTITLES_JOB = 'library.writeSubtitles';

const FIND_ON_SCREEN_JOB = 'library.findOnScreen';
const FIND_CHAPTERS_JOB = 'library.findChapters';

const IMPORT_PLAN_JOB = 'import.plan';

const IMPORT_RUN_JOB = 'import.run';

const ImportJobSchema = z.object({
  runId: z.string().uuid(),
});

/**
 * Names the queue a library-scoped kind's schedule fires on, which is a queue of its own rather than
 * the job's, since one schedule has to fan out across every library.
 *
 * @param kind - The kind of job.
 * @returns The name of the queue its schedule fires on.
 */
const scheduleTriggerKind = (kind: string): string => `${kind}.scheduled`;

type JobState = 'queued' | 'running' | 'completed' | 'failed' | 'unknown';

type JobProgress = {
  phase: Message;
  processed: number;
  total: number;
  item: string | null;
};

type RunningJob = {
  jobId: string;
  kind: string;
  subject: string | null;
  progress: JobProgress | null;
  isPaused: boolean;
};

type JobQueue = {
  startWorking: () => Promise<void>;
  enqueue: (
    kind: string,
    payload: { [key: string]: JsonValue },
    singletonKey?: string,
  ) => Promise<string | null>;
  enqueueAfter: (
    kind: string,
    payload: { [key: string]: JsonValue },
    seconds: number,
    singletonKey?: string,
  ) => Promise<string | null>;
  readState: (jobId: string) => Promise<JobState>;
  readProgress: (jobId: string) => JobProgress | null;
  reportProgress: (
    jobId: string,
    phase: Message,
    processed: number,
    total: number,
    item?: string | null,
  ) => void;
  listRunning: () => RunningJob[];
  liveJob: (kind: string, subject?: string) => Promise<string | null>;
  countWaiting: (kind: string, subject: string) => Promise<number>;
  cancel: (jobId: string) => Promise<boolean>;
  cancelFor: (subject: string) => Promise<number>;
  isCancelled: (jobId: string) => boolean;
  pause: (jobId: string) => boolean;
  resume: (jobId: string) => boolean;
  pauseAll: () => void;
  resumeAll: () => void;
  isEverythingPaused: () => boolean;
  isPaused: (jobId: string) => boolean;
  untilResumed: (jobId: string) => Promise<void>;
  currentJob: () => string | null;
  setSchedule: (queueName: string, key: string, cron: string, timezone: string) => Promise<void>;
  clearSchedule: (queueName: string, key: string) => Promise<void>;
  listSchedules: () => Promise<
    { queueName: string; key: string; cron: string; timezone: string }[]
  >;
  stop: () => Promise<void>;
};

export type { JobProgress, JobQueue, JobState, RunningJob };

export {
  CHECK_EDITED_METADATA_JOB,
  SCAN_LIBRARY_JOB,
  ScanLibraryJobSchema,
  READ_AGAIN_JOB,
  ReadAgainJobSchema,
  SCAN_REQUEST_FOLDER_JOB,
  ScanRequestFolderJobSchema,
  REFRESH_REQUESTS_JOB,
  REGENERATE_PREVIEWS_JOB,
  RegeneratePreviewsJobSchema,
  REGENERATE_TRICKPLAY_JOB,
  FETCH_LOGOS_JOB,
  PRUNE_HISTORY_JOB,
  READ_CERTIFICATES_AGAIN_JOB,
  RegenerateTrickplayJobSchema,
  FetchLogosJobSchema,
  DETECT_SEGMENTS_JOB,
  DETECTED_CREDITS_MARK,
  READ_CHAPTERS_MARK,
  DetectSegmentsJobSchema,
  CLEAR_LIBRARY_PARTS_JOB,
  ClearLibraryPartsJobSchema,
  CLEANUP_IMAGE_CACHE_JOB,
  NARROW_ARTWORK_JOB,
  CLEANUP_ARTEFACT_CACHE_JOB,
  CLEANUP_SESSIONS_JOB,
  CLEAR_OLD_DOWNLOADS_JOB,
  PREPARE_DOWNLOAD_JOB,
  PrepareDownloadJobSchema,
  CHECK_CATALOGUE_CONNECTIVITY_JOB,
  CHECK_TRANSCODER_JOB,
  CHECK_DISK_SPACE_JOB,
  TAKE_BACKUP_JOB,
  SYNC_LINKED_CATALOGUES_JOB,
  REFRESH_LIVE_TV_JOB,
  CHECK_LIVE_CHANNELS_JOB,
  CHECK_REQUESTS_JOB,
  SEND_MEDIA_DIGEST_JOB,
  SEND_TELEMETRY_JOB,
  CHECK_FOLLOWED_SERIES_JOB,
  READ_ANIME_IDS_JOB,
  READ_LIKENESS_JOB,
  MEASURE_LOUDNESS_JOB,
  READ_KEYFRAMES_AHEAD_JOB,
  DELIVER_WEBHOOK_JOB,
  PRUNE_WEBHOOK_DELIVERIES_JOB,
  PRUNE_LOGS_JOB,
  REFRESH_CATALOGUE_PLAYLISTS_JOB,
  REDRAW_CHART_COVERS_JOB,
  REBUILD_MIXES_JOB,
  FETCH_MUSIC_ARTWORK_JOB,
  PRUNE_JOB_HISTORY_JOB,
  PRUNE_RESOURCE_HISTORY_JOB,
  PRUNE_AUDIT_JOB,
  REENCODE_JOB,
  PRE_TRANSCODE_JOB,
  FETCH_SUBTITLES_JOB,
  WRITE_SUBTITLES_JOB,
  FIND_ON_SCREEN_JOB,
  FIND_CHAPTERS_JOB,
  IMPORT_PLAN_JOB,
  IMPORT_RUN_JOB,
  ImportJobSchema,
  DeliverWebhookJobSchema,
  RUN_PLUGIN_SCHEDULE_JOB,
  RunPluginScheduleJobSchema,
  RUN_PLUGIN_JOB,
  RunPluginJobSchema,
  scheduleTriggerKind,
};
