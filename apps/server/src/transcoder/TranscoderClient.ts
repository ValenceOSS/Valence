import { HardwareSchema } from '@ValenceContracts/schemas/Hardware';
import { HardwareTestReportSchema } from '@ValenceContracts/schemas/HardwareTestReport';
import type { HardwareTestReport } from '@ValenceContracts/schemas/HardwareTestReport';
import type { Hardware } from '@ValenceContracts/schemas/Hardware';
import type { PreviewQuality } from '@ValenceContracts/schemas/PreviewQuality';
import { Agent, fetch as undiciFetch, WebSocket as UndiciWebSocket } from 'undici';
import { z } from 'zod';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { TranscodeReuseSchema } from '@ValenceContracts/schemas/TranscodeReuse';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { SubtitleSettings } from '@ValenceContracts/schemas/SubtitleSettings';
import { ToneMappingSchema } from '@ValenceContracts/schemas/ToneMapping';
import {
  TranscodeDeviceSchema,
  TranscodeDeviceVendorSchema,
} from '@ValenceContracts/schemas/TranscodeDevice';
import type { TranscodeDevice } from '@ValenceContracts/schemas/TranscodeDevice';
import { PlaybackHardwareSchema } from '@ValenceContracts/schemas/PlaybackHardware';
import type { WhenDevicesFull } from '@ValenceContracts/schemas/DevicePlacement';

type HttpResponse = {
  ok: boolean;
  status: number;
  headers: { get: (name: string) => string | null };
  json: () => Promise<JsonValue>;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

type HttpRequestInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
};

type FetchLike = (url: string, init?: HttpRequestInit) => Promise<HttpResponse>;

const ProbeVideoSchema = z.object({
  index: z.number().int(),
  codec: z.string(),
  codecTag: z.string().nullable().default(null),
  width: z.number().int(),
  height: z.number().int(),
  range: z.string(),
  rangeBase: z.string().nullable().default(null),
  bitrateKbps: z.number().int().nullable(),
  bitDepth: z.number().int().nullable(),
  level: z.number().int().nullable().default(null),
  frameRate: z.number().nullable().default(null),
  isInterlaced: z.boolean().default(false),
  refFrames: z.number().int().nullable().default(null),
  pixelAspect: z.string().nullable().default(null),
  rotationDegrees: z.number().int().nullable().default(null),
});

const ProbeAudioSchema = z.object({
  index: z.number().int(),
  codec: z.string(),
  channels: z.number().int(),
  sampleRate: z.number().int().nullable().default(null),
  profile: z.string().nullable().default(null),
  language: z.string().nullable(),
  title: z.string().nullable().default(null),
  isDefault: z.boolean().default(false),
  isAtmos: z.boolean(),
  bitrateKbps: z.number().int().nullable().default(null),
});

const ProbeSubtitleSchema = z.object({
  index: z.number().int(),
  format: z.string(),
  language: z.string().nullable(),
  title: z.string().nullable(),
  isDefault: z.boolean(),
  isForced: z.boolean(),
  isImageBased: z.boolean(),
});

const MediaProbeSchema = z.object({
  container: z.string(),
  durationSeconds: z.number(),
  bitrateKbps: z.number().int().nullable(),
  video: ProbeVideoSchema.nullable(),
  canCopySegments: z.boolean().optional(),
  audioStreams: z.array(ProbeAudioSchema),
  chapters: z
    .array(
      z.object({
        title: z.string().nullable(),
        startSeconds: z.number(),
        endSeconds: z.number(),
      }),
    )
    .default([]),
  subtitleStreams: z.array(ProbeSubtitleSchema),
});

const LiveStartedSchema = z.object({ id: z.string().regex(/^[0-9a-f]{24}$/u) });

const LiveJoinedSchema = z.object({
  id: z
    .string()
    .regex(/^[0-9a-f]{24}$/u)
    .nullable(),
  others: z.number().int().nonnegative(),
});

const SessionResponseSchema = z.object({
  id: z.string().min(1),
  manifest: z.string().min(1),
  encodesVideo: z.boolean().default(false),
  encodedForKeyframes: z.boolean().default(false),
  toneMaps: z.boolean().optional(),
  reuse: TranscodeReuseSchema.default('none'),
  dashManifest: z.string().min(1).optional(),
  hardware: PlaybackHardwareSchema.optional(),
});

const DevicesSchema = z.object({
  devices: z.array(
    TranscodeDeviceSchema.extend({ vendor: TranscodeDeviceVendorSchema.catch('other') }),
  ),
});

const FolderReachSchema = z.object({
  folder: z.string(),
  isReadable: z.boolean(),
  isWritable: z.boolean(),
});

const CapabilitiesSchema = z.object({
  ffmpegVersion: z.string(),
  probeVersion: z.number().int().nonnegative().default(0),
  ffmpegSupported: z.boolean().default(true),
  encoders: z.array(
    z.object({
      codec: z.string(),
      encoder: z.string(),
      accel: z.string(),
      verified: z.boolean(),
    }),
  ),
  hardwareAccels: z.array(z.string()),
  hardwareScalers: z.array(z.string()).default([]),
  hardwareOverlays: z.array(z.string()).default([]),
  hardwareToneMaps: z.array(z.string()).default([]),
  rejected: z
    .array(
      z.object({
        codec: z.string().default(''),
        encoder: z.string(),
        accel: z.string(),
        reason: z.string(),
      }),
    )
    .default([]),
  toneMapping: ToneMappingSchema.default('unavailable'),
  canBurnTextSubtitles: z.boolean().default(false),
  canBurnImageSubtitles: z.boolean().default(false),
  canWriteSubtitles: z.boolean().default(false),
  concurrentRenders: z.number().int().nonnegative().default(0),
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
});

const KeyframesAheadSchema = z.object({
  state: z.enum(['kept', 'read', 'later', 'skipped']),
});

type KeyframesAhead = z.infer<typeof KeyframesAheadSchema>['state'] | 'unreadable';

const MeasuredLoudnessSchema = z.object({
  integratedLufs: z.number(),
  truePeak: z.number().positive(),
});

type MeasuredLoudness = z.infer<typeof MeasuredLoudnessSchema>;

const UNMEASURABLE = 422;

const UNREADABLE = 422;

const FingerprintSchema = z.object({
  framesPerSecond: z.number().positive(),
  startSeconds: z.number().nonnegative(),
  hashes: z.array(z.number()),
});

const CreditFramesSchema = z.object({
  frames: z.array(
    z.object({
      seconds: z.number(),
      blackPercent: z.number(),
      yMin: z.number(),
      yLow: z.number(),
      yHigh: z.number(),
      yMax: z.number(),
      saturation: z.number(),
    }),
  ),
});

const FaceSightingsSchema = z.object({
  sightings: z.array(
    z.object({
      personId: z.string(),
      seconds: z.number().nonnegative(),
      likeness: z.number(),
    }),
  ),
});

const HeardSongsSchema = z.object({
  heard: z.array(
    z.object({
      songId: z.string(),
      startSeconds: z.number().nonnegative(),
      endSeconds: z.number().nonnegative(),
      landmarks: z.number().int().nonnegative(),
    }),
  ),
});

const SubtitleTrackSchema = z.object({ content: z.string() });

const SpokenSchema = z.object({ text: z.string() });

const PictureSubtitleSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('ready'), content: z.string() }),
  z.object({ state: z.literal('working') }),
  z.object({ state: z.literal('unavailable') }),
]);

const GeneratedSubtitleSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('ready'), content: z.string(), language: z.string().nullable() }),
  z.object({ state: z.literal('working') }),
  z.object({ state: z.literal('unavailable') }),
]);

const FontListSchema = z.object({ names: z.array(z.string()) });

const ForgetReportSchema = z.object({ forgotten: z.boolean() });

const StopReportSchema = z.object({ stopped: z.boolean() });

const DownloadFileSchema = z.object({
  id: z.string(),
  isReady: z.boolean(),
  progress: z.number().int().min(0).max(100),
  bytesPerSecond: z.number().int().nonnegative().nullable().optional(),
  file: z.string(),
  sizeBytes: z.number().int().nonnegative().nullable().optional(),
  failure: z.string().nullable().optional(),
  secondsLeft: z.number().int().nonnegative().nullable().optional(),
});

const RenditionFileSchema = z.object({
  id: z.string(),
  isReady: z.boolean(),
  progress: z.number().int().min(0).max(100),
  bytesPerSecond: z.number().int().nonnegative().nullable().optional(),
  sizeBytes: z.number().int().nonnegative().nullable().optional(),
  failure: z.string().nullable().optional(),
});

const RenditionRemovedSchema = z.object({ removed: z.boolean() });

const RenditionStoppedSchema = z.object({ stopped: z.boolean() });

const RendersStoppedSchema = z.object({ stopped: z.number() });

const SweepReportSchema = z.object({
  removed: z.number().int().nonnegative(),
  freedBytes: z.number().int().nonnegative(),
  kept: z.number().int().nonnegative(),
  tooNew: z.number().int().nonnegative(),
});

const ArtefactUseSchema = z.object({
  count: z.number().int().nonnegative(),
  bytes: z.number().int().nonnegative(),
});

const CacheUseSchema = z.object({
  previews: ArtefactUseSchema,
  trickplay: ArtefactUseSchema,
  sessions: ArtefactUseSchema,
  atMs: z.number().int().nonnegative(),
});

type CacheUse = z.infer<typeof CacheUseSchema>;

const PreviewClipSchema = z.object({
  id: z.string(),
  url: z.string(),
  isReady: z.boolean(),
});

const TrickplayIndexSchema = z.object({
  id: z.string(),
  intervalSeconds: z.number(),
  tileWidth: z.number(),
  tileHeight: z.number(),
  columns: z.number(),
  rows: z.number(),
  sheets: z.array(z.string()),
  index: z.string(),
  isReady: z.boolean(),
});

type MediaProbe = z.infer<typeof MediaProbeSchema>;

type LiveJoined = z.infer<typeof LiveJoinedSchema>;

const RemoteStateSchema = z.object({ isRegistered: z.boolean(), hasExpired: z.boolean() });

type MediaPart = { path: string; durationSeconds: number };

type RemoteInput = { remote: string };

type MediaInput = string | readonly MediaPart[] | RemoteInput;

type RemoteFile = { url: string; hosts: readonly string[]; sizeBytes: number };
type Fingerprint = z.infer<typeof FingerprintSchema>;
type SweepReport = z.infer<typeof SweepReportSchema>;

type PreviewSweepSubject = {
  inputPath: MediaInput;
  generation: number;
  quality: PreviewQuality;
  audioStreamIndex?: number;
  atSeconds?: number;
  durationSeconds?: number;
};

type FingerprintRequest = {
  inputPath: MediaInput;
  startSeconds: number;
  durationSeconds: number;
  correlationId?: string;
};
type CreditFramesRequest = {
  inputPath: MediaInput;
  startSeconds: number;
  durationSeconds?: number;
  everyFrame?: boolean;
  correlationId?: string;
};
type CreditFrame = z.infer<typeof CreditFramesSchema>['frames'][number];

type FindFacesRequest = {
  inputPath: MediaInput;
  everySeconds: number;
  people: readonly { id: string; photo: string }[];
  correlationId?: string;
};

type FaceSighting = z.infer<typeof FaceSightingsSchema>['sightings'][number];

type SoughtSong = { id: string } & ({ path: string } | { clip: string });

type FindSongsRequest = {
  inputPath: MediaInput;
  audioStreamIndex?: number;
  songs: readonly SoughtSong[];
  correlationId?: string;
};

type HeardSong = z.infer<typeof HeardSongsSchema>['heard'][number];
type TrickplayIndex = z.infer<typeof TrickplayIndexSchema>;

type TrickplayRequest = {
  inputPath: MediaInput;
  generation: number;
  intervalSeconds: number;
  tileWidth: number;
  columns: number;
  rows: number;
  wait?: boolean;
  hardwareAccel?: string;
  keyframesOnly?: boolean;
  correlationId?: string;
};
type SessionResponse = z.infer<typeof SessionResponseSchema>;
type TranscoderCapabilities = z.infer<typeof CapabilitiesSchema>;

type DownloadRequest = {
  spec: SessionSpec;
  durationSeconds: number;
  audioStreamIndexes: number[];
  subtitleStreamIndexes: number[];
  generation: number;
};

type DownloadFile = z.infer<typeof DownloadFileSchema>;

type RenditionAudioCarry =
  | { kind: 'copy'; streamIndex: number }
  | {
      kind: 'encode';
      streamIndex: number;
      encoder: string;
      channels: number;
      maxBitrateKbps: number;
    };

type RenditionRequest = {
  spec: SessionSpec;
  carry: {
    audio: RenditionAudioCarry[];
    subtitleStreamIndexes: number[];
    colour: { primaries?: string; transfer?: string; matrix?: string; range?: string };
    keepsChapters: boolean;
  };
  durationSeconds: number;
  outputPath: string;
  fromSeconds?: number;
  forSeconds?: number;
};

type RenditionFile = z.infer<typeof RenditionFileSchema>;

type SessionSpec = {
  inputPath: MediaInput;
  startSeconds: number;
  segmentSeconds: number;
  hardwareAccel: string;
  video:
    | { kind: 'copy' }
    | {
        kind: 'encode';
        encoder: string;
        maxBitrateKbps: number;
        maxWidth: number;
        maxHeight: number;
      };
  audio:
    | { kind: 'copy' }
    | { kind: 'encode'; encoder: string; channels: number; maxBitrateKbps: number };
  sourceSize?: [number, number];
  sourceVideoCodec?: string;
  sourceRange?: string;
  sourceRangeBase?: string;
  container?: 'fmp4' | 'mpegts';
  needsIdrKeyframes?: boolean;
};

type AudioRenditionKbps = 96 | 160 | 320;

type Placement = {
  devices: { id: string; maxStreams: number | null }[];
  whenFull: WhenDevicesFull;
};

type QueueControl = {
  setConcurrency: (concurrency: number) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  runNow: (jobId: number) => Promise<boolean>;
  stopJob: (correlationId: string) => Promise<number>;
};

type Transcoder = {
  isReachable: () => Promise<boolean>;
  probe: (path: string) => Promise<MediaProbe>;
  probeRemote?: (key: string) => Promise<MediaProbe>;
  registerRemote?: (key: string, remote: RemoteFile) => Promise<void>;
  remoteState?: (key: string) => Promise<{ isRegistered: boolean; hasExpired: boolean }>;
  reachFolders?: (folders: readonly string[]) => Promise<FolderReach[]>;
  startSession: (
    spec: SessionSpec,
    deviceId?: string,
    variants?: readonly SessionSpec[],
    placement?: Placement | null,
    deferredVariants?: readonly SessionSpec[],
  ) => Promise<SessionResponse>;
  listDevices?: () => Promise<TranscodeDevice[]>;
  setPlacement?: (placement: Placement | null) => Promise<void>;
  readSessionFile: (sessionId: string, name: string) => Promise<TranscoderStreamedFile | null>;
  startLive?: (
    address: string,
    asking: {
      userAgent: string | null;
      referrer: string | null;
      proxy: string | null;
      keepsEverything?: boolean;
    },
  ) => Promise<string | null>;
  joinLive?: (
    address: string,
    roomFor?: number | null,
    leaving?: string | null,
    viewer?: string | null,
  ) => Promise<LiveJoined | null>;
  readLiveFile?: (
    liveId: string,
    name: string,
    viewer?: string | null,
  ) => Promise<TranscoderStreamedFile | null>;
  locateSessionFile?: (sessionId: string, name: string) => Promise<LocatedSessionFile | null>;
  readFile: (path: string, range: string | null) => Promise<TranscoderStreamedFile | null>;
  readAudioRendition: (
    path: string,
    kbps: AudioRenditionKbps,
    range?: string | null,
  ) => Promise<TranscoderStreamedFile | null>;
  fingerprint: (request: FingerprintRequest) => Promise<Fingerprint>;
  measureLoudness?: (path: string) => Promise<MeasuredLoudness | null>;
  readKeyframesAhead?: (
    inputPath: string,
    correlationId?: string,
    signal?: AbortSignal,
  ) => Promise<KeyframesAhead>;
  creditFrames?: (request: CreditFramesRequest) => Promise<CreditFrame[]>;
  findFaces?: (request: FindFacesRequest) => Promise<FaceSighting[]>;
  findSongs?: (request: FindSongsRequest) => Promise<HeardSong[]>;
  readSubtitle: (request: {
    inputPath: MediaInput;
    streamIndex: number;
    format?: 'webvtt' | 'ass';
  }) => Promise<string>;
  readPictureSubtitle?: (request: {
    inputPath: MediaInput;
    streamIndex: number;
    language: string | null;
  }) => Promise<z.infer<typeof PictureSubtitleSchema>>;
  hearMoment?: (request: {
    inputPath: string;
    startSeconds: number;
    durationSeconds: number;
    model: SubtitleSettings['whisperModel'];
    language: string | null;
  }) => Promise<string>;
  generateSubtitle?: (request: {
    inputPath: MediaInput;
    audioStreamIndex: number | null;
    model: SubtitleSettings['whisperModel'];
    language: string | null;
    translate: boolean;
  }) => Promise<z.infer<typeof GeneratedSubtitleSchema>>;
  listFonts: (request: { inputPath: MediaInput }) => Promise<string[]>;
  readFont: (request: { inputPath: MediaInput; name: string }) => Promise<ArrayBuffer>;
  readMonitor: () => Promise<JsonValue>;
  openMonitorSocket: () => Promise<TranscoderSocket | null>;
  readFrame: (request: {
    inputPath: MediaInput;
    atSeconds: number;
    width: number;
  }) => Promise<ArrayBuffer>;
  requestPreview: (request: {
    inputPath: MediaInput;
    generation: number;
    quality: PreviewQuality;
    wait?: boolean;
    audioStreamIndex?: number;
    atSeconds?: number;
    durationSeconds?: number;
    hardwareAccel?: string;
    correlationId?: string;
  }) => Promise<{ id: string; url: string; isReady: boolean }>;
  readPreviewFile: (
    id: string,
    name: string,
    range: string | null,
  ) => Promise<TranscoderStreamedFile | null>;
  requestDownload: (request: DownloadRequest) => Promise<DownloadFile>;
  requestRendition: (request: RenditionRequest) => Promise<RenditionFile>;
  stopRendition: (outputPath: string) => Promise<boolean>;
  forgetRendition: (outputPath: string) => Promise<boolean>;
  readDownloadFile: (
    id: string,
    name: string,
    range: string | null,
  ) => Promise<TranscoderStreamedFile | null>;
  forgetDownload: (id: string) => Promise<boolean>;
  stopDownload: (id: string) => Promise<boolean>;
  requestTrickplay: (request: TrickplayRequest) => Promise<TrickplayIndex>;
  sweepPreviews: (keep: PreviewSweepSubject[]) => Promise<SweepReport>;
  sweepTrickplay: (keep: TrickplayRequest[]) => Promise<SweepReport>;
  measureCache: () => Promise<CacheUse | null>;
  forgetPreview: (request: PreviewSweepSubject) => Promise<boolean>;
  forgetTrickplay: (request: TrickplayRequest) => Promise<boolean>;
  readTrickplayFile: (id: string, name: string) => Promise<TranscoderFile | null>;
  stopSession: (id: string, deviceId?: string) => Promise<boolean>;
  heartbeatSession: (id: string, isPlaying: boolean) => Promise<boolean>;
  capabilities: () => Promise<TranscoderCapabilities>;
  hardware?: () => Promise<Hardware>;
  testHardware?: (request: { accel: string; encoder: string }) => Promise<HardwareTestReport>;
};

type TranscoderWithQueueControl = Transcoder & { controlQueue: QueueControl };

type TranscoderFile = {
  body: ArrayBuffer;
  contentType: string;
};

type TranscoderStreamedFile = {
  body: ReadableStream<Uint8Array>;
  contentType: string;
  status: number;
  contentRange: string | null;
  contentLength: string | null;
};

type TranscoderSocket = {
  onMessage: (handler: (payload: string) => void) => void;
  onClose: (handler: () => void) => void;
  close: () => void;
};

const NOT_FOUND = 404;

const NOT_READY = 503;

const LocatedFilesSchema = z.object({
  files: z.array(z.string()).min(1),
  contentType: z.string(),
});

type LocatedSessionFile =
  | { kind: 'located'; files: string[]; contentType: string }
  | { kind: 'bytes'; file: TranscoderStreamedFile }
  | { kind: 'unlocatable' };

type StreamFetchLike = (url: string, init?: HttpRequestInit) => Promise<StreamedResponse>;

type CreateTranscoderClientOptions = {
  baseUrl: string;
  secret?: string;
  fetchImpl?: FetchLike;
  streamFetchImpl?: StreamFetchLike;
  beforeEachCall?: () => Promise<void>;
};

const UNIX_PREFIX = 'unix:';

/**
 * Splits a socket address into the socket to connect to and the URL to ask for over it, since a
 * request over a Unix socket still needs a host and a path that mean nothing to anybody.
 *
 * @param baseUrl - The configured address.
 * @returns The socket path and the URL to request, or null where it is an ordinary address.
 */
const readSocketPath = (baseUrl: string): string | null =>
  baseUrl.startsWith(UNIX_PREFIX) ? baseUrl.slice(UNIX_PREFIX.length) : null;

const narrow = <TBody>(response: {
  ok: boolean;
  status: number;
  headers: { get: (name: string) => string | null };
  json: () => Promise<TBody>;
  arrayBuffer: () => Promise<ArrayBuffer>;
}): HttpResponse => ({
  ok: response.ok,
  status: response.status,
  headers: { get: (name) => response.headers.get(name) },
  json: async () => JsonValueSchema.parse(await response.json()),
  arrayBuffer: () => response.arrayBuffer(),
});

/**
 * The ordinary network fetch, narrowed to what Valence uses.
 */
const httpFetch: FetchLike = async (url, init) => narrow(await fetch(url, init));

/**
 * A fetch over the network that waits as long as the media service takes to answer, rather than the
 * five minutes Node's own fetch gives up after — the time a piece of work can spend queued behind
 * others before it is even started.
 *
 * @returns The fetch.
 */
const createPatientHttpFetch = (): FetchLike => {
  const agent = new Agent({ headersTimeout: 0, bodyTimeout: 0 });

  return async (url, init) => narrow(await undiciFetch(url, { ...init, dispatcher: agent }));
};

const REQUEST_TIMEOUT_MILLISECONDS = 60_000;

const NO_TIMEOUT = 0;

const HEALTH_TIMEOUT_MILLISECONDS = 5_000;

const createSocketFetch = (
  socketPath: string,
  timeout = REQUEST_TIMEOUT_MILLISECONDS,
): FetchLike => {
  const agent = new Agent({
    connect: { socketPath },
    headersTimeout: timeout,
    bodyTimeout: timeout,
  });

  return async (url, init) => narrow(await undiciFetch(url, { ...init, dispatcher: agent }));
};

type StreamedResponse = {
  ok: boolean;
  status: number;
  headers: { get: (name: string) => string | null };
  body: ReadableStream<Uint8Array> | null;
};

/**
 * Opens a response whose body is read as it arrives.
 */
const createStreamFetch = (socketPath: string | null): StreamFetchLike => {
  if (socketPath === null) {
    return async (url, init) => fetch(url, init);
  }

  const agent = new Agent({ connect: { socketPath } });

  return async (url, init) => undiciFetch(url, { ...init, dispatcher: agent });
};

class TranscoderError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly answer: string | null = null,
  ) {
    super(message);
    this.name = 'TranscoderError';
  }
}

const RefusalSchema = z.object({ error: z.string().min(1) });

/**
 * Builds the error for a call the media service refused, carrying the reason it gave, so a scan or
 * a job can say what went wrong with the file instead of only which call failed.
 *
 * @param path - The call it refused.
 * @param response - Its answer.
 * @returns The error to throw.
 */
const refusalOf = async (path: string, response: HttpResponse): Promise<TranscoderError> => {
  const read = RefusalSchema.safeParse(await response.json().catch(() => null));

  return read.success
    ? new TranscoderError(
        `The media service rejected ${path}: ${read.data.error}`,
        response.status,
        read.data.error,
      )
    : new TranscoderError(`The media service rejected ${path}.`, response.status);
};

/**
 * Talks to the Rust media service over HTTP.
 */
const createTranscoderClient = ({
  baseUrl,
  secret = '',
  fetchImpl,
  streamFetchImpl,
  beforeEachCall,
}: CreateTranscoderClientOptions): TranscoderWithQueueControl => {
  const socketPath = readSocketPath(baseUrl);
  const origin = socketPath === null ? baseUrl : 'http://transcoder.local';
  const wsOrigin = origin.replace(/^http/, 'ws');
  const wsDispatcher = socketPath === null ? undefined : new Agent({ connect: { socketPath } });
  const presenting: Record<string, string> =
    secret === '' ? {} : { authorization: `Bearer ${secret}` };

  /**
   * Sends the shared secret with every request a fetcher makes, so no call can leave it off, and
   * leaves the fetcher as it was where there is no secret to send.
   */
  const presentingTheSecret = <TResponse>(
    fetcher: (url: string, init?: HttpRequestInit) => Promise<TResponse>,
  ): ((url: string, init?: HttpRequestInit) => Promise<TResponse>) =>
    secret === ''
      ? fetcher
      : (url, init) => fetcher(url, { ...init, headers: { ...init?.headers, ...presenting } });

  /**
   * Waits for whatever must come first before each request a fetcher makes — a paused job's turn —
   * outside the request, so no timeout runs while it waits.
   */
  const waitingFirst = (fetcher: FetchLike): FetchLike =>
    beforeEachCall === undefined
      ? fetcher
      : async (url, init) => {
          await beforeEachCall();

          return fetcher(url, init);
        };

  const quickFetch = fetchImpl ?? (socketPath === null ? httpFetch : createSocketFetch(socketPath));

  const call2 = presentingTheSecret(waitingFirst(quickFetch));

  const callAtOnce = presentingTheSecret(quickFetch);

  const callSlowly = presentingTheSecret(
    waitingFirst(
      fetchImpl ??
        (socketPath === null
          ? createPatientHttpFetch()
          : createSocketFetch(socketPath, NO_TIMEOUT)),
    ),
  );
  const call = async (path: string, init?: HttpRequestInit): Promise<HttpResponse> => {
    const response = await call2(`${origin}${path}`, init);

    if (!response.ok) {
      throw await refusalOf(path, response);
    }

    return response;
  };

  const streamFrom = presentingTheSecret(streamFetchImpl ?? createStreamFetch(socketPath));

  /**
   * Wraps an open WebSocket so callers see only what the monitor relay needs, never the raw socket.
   */
  const wrapSocket = (socket: UndiciWebSocket): TranscoderSocket => ({
    onMessage: (handler) => {
      socket.addEventListener('message', (event) => {
        if (typeof event.data === 'string') {
          handler(event.data);
        }
      });
    },
    onClose: (handler) => {
      socket.addEventListener('close', () => {
        handler();
      });
    },
    close: () => {
      socket.close();
    },
  });

  /**
   * Opens the transcoder's monitor feed as a WebSocket, resolving once the connection is confirmed
   * either way rather than leaving a caller waiting on a socket that will never open.
   */
  const openSocket = (): Promise<TranscoderSocket | null> =>
    new Promise((resolve) => {
      let socket: UndiciWebSocket;

      try {
        socket = new UndiciWebSocket(`${wsOrigin}/monitor/stream`, {
          headers: presenting,
          ...(wsDispatcher === undefined ? {} : { dispatcher: wsDispatcher }),
        });
      } catch {
        resolve(null);

        return;
      }

      const onOpen = () => {
        socket.removeEventListener('open', onOpen);
        socket.removeEventListener('error', onError);
        resolve(wrapSocket(socket));
      };

      const onError = () => {
        socket.removeEventListener('open', onOpen);
        socket.removeEventListener('error', onError);
        resolve(null);
      };

      socket.addEventListener('open', onOpen);
      socket.addEventListener('error', onError);
    });

  /**
   * Opens a file on the media service and hands back the body still arriving.
   */
  const openStream = async (
    url: string,
    range: string | null,
    fallbackContentType: string,
    saying: Record<string, string> = {},
  ): Promise<TranscoderStreamedFile | null> => {
    const headers = { ...saying, ...(range === null ? {} : { range }) };
    const response = await streamFrom(url, Object.keys(headers).length === 0 ? {} : { headers });

    if (!response.ok || response.body === null) {
      return null;
    }

    return {
      body: response.body,
      contentType: response.headers.get('content-type') ?? fallbackContentType,
      status: response.status,
      contentRange: response.headers.get('content-range'),
      contentLength: response.headers.get('content-length'),
    };
  };

  const postJson = (path: string, body: object): Promise<HttpResponse> =>
    call(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  /**
   * Asks for something that is about the work rather than part of it — whether the service answers,
   * what it is doing, stopping or holding it — at once, without waiting on a paused job's turn.
   */
  const askAtOnce = async (path: string, init?: HttpRequestInit): Promise<HttpResponse> => {
    const response = await callAtOnce(`${origin}${path}`, init);

    if (!response.ok) {
      throw await refusalOf(path, response);
    }

    return response;
  };

  const postJsonAtOnce = (path: string, body: object): Promise<HttpResponse> =>
    askAtOnce(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  /**
   * Asks for something that is worked out rather than read, and waits for as long as it takes.
   *
   * No clock at all. A preview is an encode, a sheet is a thumbnail a minute across a whole film, and
   * a fingerprint is minutes of sound decoded — all queued behind whatever else the media service is
   * doing, so any number picked here would be a guess at how long a stranger's file takes to work
   * through. Being wrong about it reports work that is progressing normally as a failure: a minute's
   * clock on fingerprints gave up on episode after episode while they were still waiting their turn,
   * and each one's intro went undetected.
   *
   * Nothing is given up by waiting. The connection is the liveness signal: a media service that dies
   * closes the socket and the request fails at once, which is the case a timeout was protecting
   * against. Work that fails still fails, because ffmpeg says so.
   *
   * @param path - What to ask for.
   * @param body - The request.
   * @returns What the media service answered.
   */
  const postRender = async (path: string, body: object): Promise<HttpResponse> => {
    const response = await callSlowly(`${origin}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw await refusalOf(path, response);
    }

    return response;
  };

  const controlQueue: QueueControl = {
    setConcurrency: async (concurrency) => {
      await postJsonAtOnce('/queue/concurrency', { concurrency });
    },
    pause: async () => {
      await postJsonAtOnce('/queue/pause', {});
    },
    resume: async () => {
      await postJsonAtOnce('/queue/resume', {});
    },
    runNow: async (jobId) => {
      const response = await call2(`${origin}/queue/jobs/${jobId.toString()}/run-now`, {
        method: 'POST',
      });

      return response.ok;
    },
    stopJob: async (correlationId) =>
      RendersStoppedSchema.parse(
        await (await postJsonAtOnce('/renders/stop', { correlationId })).json(),
      ).stopped,
  };

  return {
    controlQueue,
    isReachable: async () => {
      const response = await Promise.race([
        callAtOnce(`${origin}/health`).catch(() => null),
        new Promise<null>((resolve) => {
          setTimeout(() => {
            resolve(null);
          }, HEALTH_TIMEOUT_MILLISECONDS).unref();
        }),
      ]);

      return response !== null && response.ok;
    },

    probe: async (path) =>
      MediaProbeSchema.parse(await (await postJson('/probe', { path })).json()),

    probeRemote: async (key) =>
      MediaProbeSchema.parse(await (await postJson('/probe', { path: { remote: key } })).json()),

    registerRemote: async (key, remote) => {
      await call(`/remote/${encodeURIComponent(key)}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(remote),
      });
    },

    remoteState: async (key) =>
      RemoteStateSchema.parse(await (await call(`/remote/${encodeURIComponent(key)}`)).json()),

    reachFolders: async (folders) =>
      z.array(FolderReachSchema).parse(await (await postJson('/reach', { folders })).json()),

    startSession: async (spec, deviceId, variants = [], placement = null, deferredVariants = []) =>
      SessionResponseSchema.parse(
        await (
          await postJson('/sessions', {
            ...spec,
            ...(deviceId === undefined ? {} : { deviceId }),
            ...(variants.length === 0 ? {} : { variants }),
            ...(placement === null ? {} : { placement }),
            ...(deferredVariants.length === 0 ? {} : { deferredVariants }),
          })
        ).json(),
      ),

    listDevices: async () => {
      const response = await call2(`${origin}/devices`);

      if (response.status === NOT_FOUND) {
        return [];
      }

      if (!response.ok) {
        throw await refusalOf('/devices', response);
      }

      return DevicesSchema.parse(await response.json()).devices;
    },

    setPlacement: async (placement) => {
      const response = await call2(`${origin}/placement`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(placement),
      });

      if (!response.ok && response.status !== NOT_FOUND) {
        throw await refusalOf('/placement', response);
      }
    },

    startLive: async (address, asking) => {
      const response = await callSlowly(`${origin}/live`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ address, ...asking }),
      }).catch(() => null);
      const read = LiveStartedSchema.safeParse(
        response?.ok === true ? await response.json() : null,
      );

      return read.success ? read.data.id : null;
    },

    joinLive: async (address, roomFor = null, leaving = null, viewer = null) => {
      const response = await call2(`${origin}/live/join`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          address,
          ...(roomFor === null ? {} : { roomFor }),
          ...(leaving === null ? {} : { leaving }),
          ...(viewer === null ? {} : { viewer }),
        }),
      }).catch(() => null);
      const read = LiveJoinedSchema.safeParse(response?.ok === true ? await response.json() : null);

      return read.success ? read.data : null;
    },

    readLiveFile: async (liveId, name, viewer = null) =>
      openStream(
        `${origin}/live/${encodeURIComponent(liveId)}/${encodeURIComponent(name)}`,
        null,
        'application/octet-stream',
        viewer === null ? {} : { 'x-valence-viewer': viewer },
      ),

    readSessionFile: async (sessionId, name) =>
      openStream(
        `${origin}/sessions/${encodeURIComponent(sessionId)}/${encodeURIComponent(name)}`,
        null,
        'application/octet-stream',
      ),

    locateSessionFile: async (sessionId, name) => {
      const response = await streamFrom(
        `${origin}/sessions/${encodeURIComponent(sessionId)}/${encodeURIComponent(name)}?locate=true`,
      );

      if (response.status === NOT_FOUND || response.status === NOT_READY) {
        return null;
      }

      if (!response.ok || response.body === null) {
        return { kind: 'unlocatable' };
      }

      const contentType = response.headers.get('content-type') ?? 'application/octet-stream';

      if (!contentType.startsWith('application/json')) {
        return {
          kind: 'bytes',
          file: {
            body: response.body,
            contentType,
            status: response.status,
            contentRange: response.headers.get('content-range'),
            contentLength: response.headers.get('content-length'),
          },
        };
      }

      const located = LocatedFilesSchema.safeParse(await new Response(response.body).json());

      return located.success ? { kind: 'located', ...located.data } : { kind: 'unlocatable' };
    },

    readFile: async (path, range) =>
      openStream(
        `${origin}/file?path=${encodeURIComponent(path)}`,
        range,
        'application/octet-stream',
      ),

    readAudioRendition: async (path, kbps, range = null) =>
      openStream(
        `${origin}/audio?path=${encodeURIComponent(path)}&kbps=${kbps}`,
        range,
        'audio/mp4',
      ),

    fingerprint: async (request) =>
      FingerprintSchema.parse(await (await postRender('/fingerprint', request)).json()),

    readKeyframesAhead: async (inputPath, correlationId, signal) => {
      const response = await callSlowly(`${origin}/keyframes`, {
        method: 'POST',
        ...(signal === undefined ? {} : { signal }),
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          inputPath,
          ...(correlationId === undefined ? {} : { correlationId }),
        }),
      });

      if (response.status === UNREADABLE) {
        return 'unreadable';
      }

      if (!response.ok) {
        throw new TranscoderError(
          'The media service could not read where a film can be cut.',
          response.status,
        );
      }

      return KeyframesAheadSchema.parse(await response.json()).state;
    },

    measureLoudness: async (path) => {
      const response = await callSlowly(`${origin}/loudness?path=${encodeURIComponent(path)}`, {});

      if (response.status === UNMEASURABLE) {
        return null;
      }

      if (!response.ok) {
        throw new TranscoderError('The media service could not measure a track.', response.status);
      }

      return MeasuredLoudnessSchema.parse(await response.json());
    },

    creditFrames: async (request) =>
      CreditFramesSchema.parse(await (await postRender('/credit-frames', request)).json()).frames,

    findFaces: async (request) =>
      FaceSightingsSchema.parse(await (await postRender('/faces', request)).json()).sightings,

    findSongs: async (request) =>
      HeardSongsSchema.parse(await (await postRender('/songs', request)).json()).heard,

    readFrame: async (request) => (await postJson('/frame', request)).arrayBuffer(),

    requestPreview: async (request) =>
      PreviewClipSchema.parse(await (await postRender('/previews', request)).json()),

    readPreviewFile: async (id, name, range) =>
      openStream(
        `${origin}/previews/${encodeURIComponent(id)}/${encodeURIComponent(name)}`,
        range,
        'video/mp4',
      ),

    sweepPreviews: async (keep) =>
      SweepReportSchema.parse(await (await postJson('/previews/sweep', { keep })).json()),

    sweepTrickplay: async (keep) =>
      SweepReportSchema.parse(await (await postJson('/trickplay/sweep', { keep })).json()),

    measureCache: async () => {
      const answered = await postJson('/cache/measure', {}).catch(() => null);

      if (answered === null) {
        return null;
      }

      const parsed = CacheUseSchema.safeParse(await answered.json().catch(() => null));

      return parsed.success ? parsed.data : null;
    },

    forgetPreview: async (request) =>
      ForgetReportSchema.parse(await (await postJson('/previews/forget', request)).json())
        .forgotten,

    forgetTrickplay: async (request) =>
      ForgetReportSchema.parse(await (await postJson('/trickplay/forget', request)).json())
        .forgotten,

    listFonts: async (request) =>
      FontListSchema.parse(await (await postRender('/fonts', request)).json()).names,

    readFont: async (request) => (await postRender('/fonts/read', request)).arrayBuffer(),

    readMonitor: async () => (await askAtOnce('/monitor')).json(),

    openMonitorSocket: () => openSocket(),

    readSubtitle: async (request) =>
      SubtitleTrackSchema.parse(await (await postRender('/subtitles', request)).json()).content,

    readPictureSubtitle: async (request) =>
      PictureSubtitleSchema.parse(await (await postRender('/subtitles/pictures', request)).json()),

    generateSubtitle: async (request) =>
      GeneratedSubtitleSchema.parse(
        await (await postRender('/subtitles/generated', request)).json(),
      ),

    hearMoment: async (request) =>
      SpokenSchema.parse(await (await postRender('/speech/heard', request)).json()).text,

    requestDownload: async (request) =>
      DownloadFileSchema.parse(await (await postJson('/downloads', request)).json()),

    requestRendition: async (request) =>
      RenditionFileSchema.parse(await (await postRender('/renditions', request)).json()),

    stopRendition: async (outputPath) =>
      RenditionStoppedSchema.parse(
        await (await postJson('/renditions/stop', { outputPath })).json(),
      ).stopped,

    forgetRendition: async (outputPath) =>
      RenditionRemovedSchema.parse(
        await (await postJson('/renditions/forget', { outputPath })).json(),
      ).removed,

    readDownloadFile: async (id, name, range) =>
      openStream(
        `${origin}/downloads/${encodeURIComponent(id)}/${encodeURIComponent(name)}`,
        range,
        'video/mp4',
      ),

    forgetDownload: async (id) =>
      ForgetReportSchema.parse(await (await postJson('/downloads/forget', { id })).json())
        .forgotten,

    stopDownload: async (id) =>
      StopReportSchema.parse(await (await postJson('/downloads/stop', { id })).json()).stopped,

    requestTrickplay: async (request) =>
      TrickplayIndexSchema.parse(await (await postRender('/trickplay', request)).json()),

    readTrickplayFile: async (id, name) => {
      const response = await call2(
        `${origin}/trickplay/${encodeURIComponent(id)}/${encodeURIComponent(name)}`,
      );

      if (!response.ok) {
        return null;
      }

      return {
        body: await response.arrayBuffer(),
        contentType: response.headers.get('content-type') ?? 'application/octet-stream',
      };
    },

    stopSession: async (id, deviceId) => {
      const asked = deviceId === undefined ? '' : `?deviceId=${encodeURIComponent(deviceId)}`;
      const response = await call2(`${origin}/sessions/${id}${asked}`, { method: 'DELETE' });

      return response.ok;
    },

    heartbeatSession: async (id, isPlaying) => {
      const response = await call2(`${origin}/sessions/${encodeURIComponent(id)}/heartbeat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ isPlaying }),
      });

      return response.ok;
    },

    capabilities: async () => CapabilitiesSchema.parse(await (await call('/capabilities')).json()),

    hardware: async () => HardwareSchema.parse(await (await call('/hardware')).json()),

    testHardware: async (request) =>
      HardwareTestReportSchema.parse(await (await postRender('/hardware/test', request)).json()),
  };
};

type FolderReach = z.infer<typeof FolderReachSchema>;

export type {
  KeyframesAhead,
  FolderReach,
  LocatedSessionFile,
  QueueControl,
  TranscoderWithQueueControl,
  AudioRenditionKbps,
  FetchLike,
  HttpResponse,
  MediaInput,
  MediaPart,
  RemoteFile,
  RemoteInput,
  MeasuredLoudness,
  LiveJoined,
  MediaProbe,
  Placement,
  SessionResponse,
  DownloadFile,
  DownloadRequest,
  RenditionAudioCarry,
  RenditionFile,
  RenditionRequest,
  SessionSpec,
  Transcoder,
  TranscoderCapabilities,
  TrickplayIndex,
  TrickplayRequest,
  Fingerprint,
  FingerprintRequest,
  CreditFrame,
  CreditFramesRequest,
  FaceSighting,
  FindFacesRequest,
  FindSongsRequest,
  HeardSong,
  SoughtSong,
  TranscoderFile,
  TranscoderStreamedFile,
  PreviewSweepSubject,
  SweepReport,
  CacheUse,
  TranscoderSocket,
};

export { createTranscoderClient, readSocketPath, TranscoderError, MediaProbeSchema };
