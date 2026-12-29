import { KeptCopySchema } from '@ValenceContracts/schemas/KeptCopy';
import { MessageSchema } from '@ValenceI18n/MessageSchema';
import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  PlaybackProblemReportSchema,
  PlaybackProblemSchema,
} from '@ValenceContracts/schemas/PlaybackProblem';
import { PlaybackPlanSchema } from '@ValenceContracts/schemas/PlaybackPlan';
import { PlaybackNoteSchema } from '@ValenceContracts/schemas/PlaybackNote';
import { PlaybackStartReasonSchema } from '@ValenceContracts/schemas/PlaybackStartReason';
import { DeviceProfileSchema } from '@ValenceContracts/schemas/DeviceProfile';
import { QualityStepIdSchema } from '@ValenceContracts/schemas/QualityStep';
import { ConvertedSchema } from '@ValenceContracts/schemas/Converted';
import { TranscodeReuseSchema } from '@ValenceContracts/schemas/TranscodeReuse';
import { PLAYBACK_MODES } from '@ValenceContracts/functions/describePlaybackMode';
const PlaybackError = RefusalSchema.openapi('PlaybackError');

const PlaybackRefusal = RefusalSchema.extend({ problem: PlaybackProblemSchema }).openapi(
  'PlaybackRefusal',
);

const ExplainResponse = z
  .object({ mode: z.enum(PLAYBACK_MODES), plan: PlaybackPlanSchema })
  .openapi('PlaybackExplainResponse');

const StartRequest = z
  .object({
    deviceProfile: DeviceProfileSchema,
    clientId: z.string().min(1).optional(),
    startSeconds: z.number().int().nonnegative().optional(),
    audioStreamIndex: z.number().int().nonnegative().optional(),
    audioLanguage: z
      .string()
      .min(1)
      .max(40)
      .optional()
      .describe(
        "The language to hear, where nothing chose a track: the track in it is taken in place of the library's own language, in whichever copy of the title is played, and the file is still handed over as it is where that track is the one it plays by itself. An explicit audioStreamIndex wins over it. Reported as the playback.audioLanguage feature.",
      ),
    subtitleStreamIndex: z.number().int().nonnegative().optional(),
    burnInSubtitleId: z.string().min(1).optional(),
    requestedQuality: QualityStepIdSchema.optional(),
    isAdaptive: z.boolean().optional(),
    converted: ConvertedSchema.optional(),
    isCast: z
      .boolean()
      .optional()
      .describe(
        'Whether a device this client casts to will play it, such as a Chromecast. That device has no session of its own, so it is always sent a stream and never the file itself.',
      ),
    picksItsOwnSound: z
      .boolean()
      .optional()
      .describe(
        'Whether this client can choose the sound itself from the whole file. Sent with the track it wants, or without one to take whichever the server chooses: where the file could be handed over whole it is, whichever track that is, and the client picks it from the file; otherwise the track is delivered as asked.',
      ),
    isReadiedAhead: z
      .boolean()
      .optional()
      .describe(
        'Whether this is the next episode, made ready before the one playing ends so it can follow on with no gap. It is not counted as playing until the client says it has begun.',
      ),
    startedBecause: PlaybackStartReasonSchema.optional().describe(
      'Why the client is asking for a stream: opening the title, a quality or track change, or putting playback right after something went wrong. Written to the server log beside the start.',
    ),
    refusedOrigins: z
      .array(z.string().url().max(200))
      .max(16)
      .optional()
      .describe(
        "Linked servers' addresses this client could not fetch from directly, such as where a page's Content-Security-Policy forbids them. A linked title from one of them is streamed through this server instead.",
      ),
  })
  .openapi('PlaybackStartRequest');

const ExplainRequest = StartRequest.omit({
  converted: true,
  isCast: true,
  isReadiedAhead: true,
  picksItsOwnSound: true,
  startedBecause: true,
  refusedOrigins: true,
}).openapi('PlaybackExplainRequest');

const DeliverySchema = z
  .union([
    z.object({
      kind: z.literal('hls'),
      manifestUrl: z.string(),
      dashUrl: z.string().nullable().default(null),
    }),
    z.object({ kind: z.literal('direct'), url: z.string() }),
  ])
  .openapi('PlaybackDelivery');

const StartResponse = z
  .object({
    sessionId: z.string(),
    delivery: DeliverySchema,
    mode: z.enum(PLAYBACK_MODES),
    plan: PlaybackPlanSchema,
    warnings: z.array(MessageSchema),
    reuse: TranscodeReuseSchema.nullable(),
    keptCopies: z.array(KeptCopySchema).default([]),
    playsEpisodesGapless: z
      .boolean()
      .default(false)
      .describe('Whether the next episode should be made ready ahead and follow on with no gap.'),
  })
  .openapi('PlaybackStartResponse');

const explainRoute = createRoute({
  method: 'post',
  path: '/api/playback/{mediaId}/explain',
  tags: ['Playback'],
  summary: 'Explain how an item would be played, without starting a session',
  request: {
    params: z.object({ mediaId: z.string().uuid() }),
    body: { content: { 'application/json': { schema: ExplainRequest } } },
  },
  responses: {
    200: {
      description: 'The plan negotiation would produce',
      content: { 'application/json': { schema: ExplainResponse } },
    },
    404: {
      description: 'No such media item',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const startRoute = createRoute({
  method: 'post',
  path: '/api/playback/{mediaId}/session',
  tags: ['Playback'],
  summary: 'Start a playback session',
  request: {
    params: z.object({ mediaId: z.string().uuid() }),
    body: { content: { 'application/json': { schema: StartRequest } } },
  },
  responses: {
    200: {
      description: 'The session, and why it is shaped the way it is',
      content: { 'application/json': { schema: StartResponse } },
    },
    403: {
      description:
        'A film played from a source, which this viewer may not play from sources, or screen time that is up or at bedtime',
      content: { 'application/json': { schema: PlaybackRefusal } },
    },
    404: {
      description: 'No such media item',
      content: { 'application/json': { schema: PlaybackRefusal } },
    },
    422: {
      description: 'This server cannot produce a stream this client can play',
      content: { 'application/json': { schema: PlaybackRefusal } },
    },
    429: {
      description: 'This account is already streaming as many times as it may at once',
      content: { 'application/json': { schema: PlaybackRefusal } },
    },
    500: {
      description: 'The media service could not start',
      content: { 'application/json': { schema: PlaybackRefusal } },
    },
  },
});

const sessionFileRoute = createRoute({
  method: 'get',
  path: '/api/playback/session/{sessionId}/{name}',
  tags: ['Playback'],
  summary: 'Read a manifest or segment from a session',
  request: {
    params: z.object({ sessionId: z.string().min(1), name: z.string().min(1) }),
  },
  responses: {
    200: { description: 'The manifest or segment' },
    403: {
      description: 'That session belongs to somebody else',
      content: { 'application/json': { schema: PlaybackError } },
    },
    404: {
      description: 'No such session or segment',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const castRoute = createRoute({
  method: 'post',
  path: '/api/playback/session/{sessionId}/cast',
  tags: ['Playback'],
  summary: 'Get an address for a device being cast to',
  description:
    'A device being cast to, such as a Chromecast, has no session of its own, so it cannot read the session the address of which it is handed. This answers an address for the same session that carries a ticket instead, good for that session only and for a few hours.',
  request: {
    params: z.object({ sessionId: z.string().min(1) }),
  },
  responses: {
    200: {
      description: 'The address to hand the device',
      content: {
        'application/json': {
          schema: z.object({ manifestUrl: z.string() }).openapi('PlaybackCastAddress'),
        },
      },
    },
    403: {
      description: 'That session belongs to somebody else',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const castFileRoute = createRoute({
  method: 'get',
  path: '/api/playback/cast/{ticket}/{name}',
  tags: ['Playback'],
  summary: 'Read a manifest or segment for a device being cast to',
  request: {
    params: z.object({ ticket: z.string().min(1), name: z.string().min(1) }),
  },
  responses: {
    200: { description: 'The manifest or segment' },
    404: {
      description: 'No such ticket, session or segment',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const stopRoute = createRoute({
  method: 'delete',
  path: '/api/playback/session/{sessionId}',
  tags: ['Playback'],
  summary: 'Stop a playback session',
  request: {
    params: z.object({ sessionId: z.string().min(1) }),
    query: z.object({ clientId: z.string().min(1).optional() }),
  },
  responses: {
    204: { description: 'The session was stopped' },
    403: {
      description: 'The device named belongs to another account',
      content: { 'application/json': { schema: PlaybackError } },
    },
    404: {
      description: 'No such session',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const HeartbeatRequest = z
  .object({
    isPlaying: z.boolean(),
  })
  .openapi('PlaybackHeartbeatRequest');

const heartbeatRoute = createRoute({
  method: 'post',
  path: '/api/playback/session/{sessionId}/heartbeat',
  tags: ['Playback'],
  summary: 'Report that a session is still wanted, and whether it is playing',
  request: {
    params: z.object({ sessionId: z.string().min(1) }),
    query: z.object({ clientId: z.string().min(1).optional() }),
    body: { content: { 'application/json': { schema: HeartbeatRequest } } },
  },
  responses: {
    204: { description: 'The heartbeat was recorded' },
    403: {
      description: 'The device named belongs to another account',
      content: { 'application/json': { schema: PlaybackError } },
    },
    404: {
      description: 'No such session',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const beginRoute = createRoute({
  method: 'post',
  path: '/api/playback/session/{sessionId}/begin',
  tags: ['Playback'],
  summary: 'Say that a session made ready ahead has begun playing',
  request: {
    params: z.object({ sessionId: z.string().min(1) }),
    query: z.object({ clientId: z.string().min(1).optional() }),
  },
  responses: {
    204: { description: 'The session is now counted as playing' },
    403: {
      description:
        'The session belongs to somebody else, or its profile’s screen time is up or it is bedtime',
      content: { 'application/json': { schema: PlaybackError } },
    },
    404: {
      description: 'No session was made ready ahead under that id',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const problemRoute = createRoute({
  method: 'post',
  path: '/api/playback/problems',
  tags: ['Playback'],
  summary: 'Report what stopped something playing, for the server log and its admin',
  request: {
    query: z.object({ clientId: z.string().min(1).optional() }),
    body: { content: { 'application/json': { schema: PlaybackProblemReportSchema } } },
  },
  responses: {
    204: { description: 'The report was written to the server log' },
    403: {
      description: 'The device named belongs to another account',
      content: { 'application/json': { schema: PlaybackError } },
    },
    429: {
      description: 'This device has reported too many problems lately',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const noteRoute = createRoute({
  method: 'post',
  path: '/api/playback/notes',
  tags: ['Playback'],
  summary:
    'Note something a player put right by itself, such as a recovery, a watch party catching it up or its engine handing a film to the server, for the server log',
  request: {
    query: z.object({ clientId: z.string().min(1).optional() }),
    body: { content: { 'application/json': { schema: PlaybackNoteSchema } } },
  },
  responses: {
    204: { description: 'The note was written to the server log' },
    403: {
      description: 'The device named belongs to another account',
      content: { 'application/json': { schema: PlaybackError } },
    },
    429: {
      description: 'This device has sent too many notes lately',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const directFileRoute = createRoute({
  method: 'get',
  path: '/api/playback/{mediaId}/file',
  tags: ['Playback'],
  summary: 'Stream the original file, or a copy kept alongside it, for direct play',
  request: {
    params: z.object({ mediaId: z.string().uuid() }),
    query: z.object({ rendition: z.string().uuid().optional() }),
  },
  responses: {
    200: { description: 'The whole file' },
    206: { description: 'The requested byte range' },
    403: {
      description:
        'A film played from a source, which this viewer may not play from sources, or a profile whose screen time is up or whose bedtime it is',
      content: { 'application/json': { schema: PlaybackError } },
    },
    404: {
      description: 'No such media item',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const TrickplayResponse = z
  .object({
    id: z.string(),
    url: z.string(),
    intervalSeconds: z.number(),
    tileWidth: z.number(),
    tileHeight: z.number(),
  })
  .openapi('TrickplayResponse');

const trickplayRoute = createRoute({
  method: 'post',
  path: '/api/playback/{mediaId}/trickplay',
  tags: ['Playback'],
  summary: 'Render seek-bar preview thumbnails',
  request: { params: z.object({ mediaId: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Where to find the thumbnails',
      content: { 'application/json': { schema: TrickplayResponse } },
    },
    404: {
      description: 'No such media item',
      content: { 'application/json': { schema: PlaybackError } },
    },
    500: {
      description: 'The thumbnails could not be rendered',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const frameRoute = createRoute({
  method: 'get',
  path: '/api/playback/{mediaId}/frame',
  tags: ['Playback'],
  summary: 'Read a single frame as a picture',
  request: {
    params: z.object({ mediaId: z.string().uuid() }),
    query: z.object({
      seconds: z.coerce.number().int().nonnegative().default(0),
      width: z.coerce.number().int().positive().max(3840).default(1280),
    }),
  },
  responses: {
    200: { description: 'The frame' },
    404: {
      description: 'No such media item, or no frame there',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

const trickplayFileRoute = createRoute({
  method: 'get',
  path: '/api/playback/trickplay/{trickplayId}/{name}',
  tags: ['Playback'],
  summary: 'Read a thumbnail index or sheet',
  request: {
    params: z.object({ trickplayId: z.string().min(1), name: z.string().min(1) }),
  },
  responses: {
    200: { description: 'The index or sheet' },
    404: {
      description: 'No such thumbnails',
      content: { 'application/json': { schema: PlaybackError } },
    },
  },
});

export {
  ExplainResponse,
  StartResponse,
  TrickplayResponse,
  explainRoute,
  startRoute,
  sessionFileRoute,
  castRoute,
  castFileRoute,
  directFileRoute,
  trickplayRoute,
  trickplayFileRoute,
  frameRoute,
  stopRoute,
  heartbeatRoute,
  beginRoute,
  problemRoute,
  noteRoute,
};
