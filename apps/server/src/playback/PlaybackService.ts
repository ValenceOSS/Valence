import type { Message } from '@ValenceI18n/MessageSchema';
import type { DeviceProfile } from '@ValenceContracts/schemas/DeviceProfile';
import type { PlaybackPlan } from '@ValenceContracts/schemas/PlaybackPlan';
import type { PlaybackMode } from '@ValenceContracts/functions/describePlaybackMode';
import type { QualityStepId } from '@ValenceContracts/schemas/QualityStep';
import type { TranscodeReuse } from '@ValenceContracts/schemas/TranscodeReuse';
import type { KeptCopy } from '@ValenceContracts/schemas/KeptCopy';
import type { Converted } from '@ValenceContracts/schemas/Converted';
import type { PlaybackProblem } from '@ValenceContracts/schemas/PlaybackProblem';
import type { PlaybackHardware } from '@ValenceContracts/schemas/PlaybackHardware';
import type { PresencePlaybackHealth } from '@ValenceServer/presence/PresenceService';
type Explanation = {
  mode: PlaybackMode;
  plan: PlaybackPlan;
};

type Delivery =
  | { kind: 'hls'; manifestUrl: string; dashUrl: string | null }
  | { kind: 'direct'; url: string };

type StartedSession = Explanation & {
  sessionId: string;
  delivery: Delivery;
  warnings: Message[];
  reuse: TranscodeReuse | null;
  keptCopies: KeptCopy[];
  hardware?: PlaybackHardware | null;
};

type StartOutcome =
  | { kind: 'started'; session: StartedSession }
  | { kind: 'notFound' }
  | { kind: 'unsupported'; reason: Message }
  | { kind: 'failed'; reason: Message; problem: PlaybackProblem };

type SessionFile = {
  body: ReadableStream<Uint8Array>;
  contentType: string;
  contentRange: string | null;
  contentLength: string | null;
};

type StoredFile = {
  body: ArrayBuffer;
  contentType: string;
};

type RangedFile = {
  body: ReadableStream<Uint8Array>;
  contentType: string;
  status: number;
  contentRange: string | null;
  contentLength: string | null;
};

type PreviewRead = { kind: 'ready'; file: RangedFile } | { kind: 'pending' } | { kind: 'absent' };

type PlaybackService = {
  explain: (
    mediaId: string,
    profile: DeviceProfile,
    requestedQuality?: QualityStepId,
    audioLanguage?: string,
  ) => Promise<Explanation | null>;
  start: (
    mediaId: string,
    profile: DeviceProfile,
    startSeconds: number,
    audioStreamIndex?: number,
    requestedQuality?: QualityStepId,
    deviceId?: string,
    subtitleStreamIndex?: number,
    isAdaptive?: boolean,
    converted?: Converted,
    burnInSubtitleId?: string,
    isCast?: boolean,
    picksItsOwnSound?: boolean,
    refusedOrigins?: readonly string[],
    audioLanguage?: string,
    qualityCeiling?: QualityStepId,
  ) => Promise<StartOutcome>;
  readSessionFile: (sessionId: string, name: string) => Promise<SessionFile | null>;
  readDirectFile: (
    mediaId: string,
    range: string | null,
    renditionId?: string | null,
  ) => Promise<RangedFile | null>;
  fitsLimit: (
    mediaId: string,
    renditionId: string | null,
    limit: { maxQuality: QualityStepId | null; maxBitrateKbps: number | null },
  ) => Promise<boolean>;
  trickplay: (mediaId: string) => Promise<Trickplay | null>;
  readFrame: (mediaId: string, seconds: number, width: number) => Promise<ArrayBuffer | null>;
  readPreview: (mediaId: string, range: string | null) => Promise<PreviewRead>;
  readTrickplayFile: (trickplayId: string, name: string) => Promise<StoredFile | null>;
  stop: (sessionId: string, deviceId?: string) => Promise<boolean>;
  heartbeat: (sessionId: string, isPlaying: boolean) => Promise<boolean>;
  relayPresence: (
    deviceId: string,
    mediaId: string,
    isPlaying: boolean,
    health?: PresencePlaybackHealth,
  ) => void;
};

type Trickplay = {
  id: string;
  url: string;
  intervalSeconds: number;
  tileWidth: number;
  tileHeight: number;
};

const SEGMENT_SECONDS = 4;

const SHORT_SEGMENT_SECONDS = 2;

const TRICKPLAY_INTERVAL_SECONDS = 10;

const TRICKPLAY_TILE_WIDTH = 320;
const TRICKPLAY_COLUMNS = 10;
const TRICKPLAY_ROWS = 10;

export type { Delivery, PlaybackService, PreviewRead, StartOutcome, StartedSession, Trickplay };

export {
  SEGMENT_SECONDS,
  SHORT_SEGMENT_SECONDS,
  TRICKPLAY_INTERVAL_SECONDS,
  TRICKPLAY_TILE_WIDTH,
  TRICKPLAY_COLUMNS,
  TRICKPLAY_ROWS,
};
