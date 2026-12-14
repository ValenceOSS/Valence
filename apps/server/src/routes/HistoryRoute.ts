import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  HistorySummaryRangeSchema,
  HistorySummarySchema,
} from '@ValenceContracts/schemas/HistorySummary';

const HistoryError = RefusalSchema.openapi('HistoryError');

const Viewing = z
  .object({
    id: z.string(),
    mediaItemId: z.string(),
    title: z.string().nullable(),
    seriesTitle: z.string().nullable(),
    seasonNumber: z.number().int().nullable(),
    episodeNumber: z.number().int().nullable(),
    startedAt: z.string().datetime(),
    lastWatchedAt: z.string().datetime(),
    secondsWatched: z.number().nonnegative(),
    isFinished: z.boolean(),
  })
  .openapi('Viewing');

const listHistoryRoute = createRoute({
  method: 'get',
  path: '/api/history',
  tags: ['History'],
  summary: 'List what this profile has watched',
  request: {
    query: z.object({
      limit: z.coerce.number().int().positive().max(200).optional(),
      offset: z.coerce.number().int().nonnegative().optional(),
    }),
  },
  responses: {
    200: {
      description: 'What was watched',
      content: { 'application/json': { schema: z.object({ viewings: z.array(Viewing) }) } },
    },
    401: {
      description: 'Nobody is signed in',
      content: { 'application/json': { schema: HistoryError } },
    },
  },
});

const forgetViewingRoute = createRoute({
  method: 'delete',
  path: '/api/history/{id}',
  tags: ['History'],
  summary: 'Forget one thing watched',
  request: { params: z.object({ id: z.string().min(1) }) },
  responses: {
    204: { description: 'It is forgotten' },
    401: {
      description: 'Nobody is signed in',
      content: { 'application/json': { schema: HistoryError } },
    },
    404: {
      description: 'No such viewing for this profile',
      content: { 'application/json': { schema: HistoryError } },
    },
  },
});

const forgetTitleRoute = createRoute({
  method: 'delete',
  path: '/api/history/titles/{mediaId}',
  tags: ['History'],
  summary: 'Forget everything this profile watched of one film or series',
  description:
    'Named by a film, forgets every viewing of it; named by an episode, forgets every viewing of every episode of its series.',
  request: { params: z.object({ mediaId: z.string().min(1) }) },
  responses: {
    200: {
      description: 'How much was forgotten',
      content: {
        'application/json': { schema: z.object({ forgotten: z.number().int().nonnegative() }) },
      },
    },
    401: {
      description: 'Nobody is signed in',
      content: { 'application/json': { schema: HistoryError } },
    },
  },
});

const forgetHistoryRoute = createRoute({
  method: 'delete',
  path: '/api/history',
  tags: ['History'],
  summary: 'Forget everything this profile has watched',
  responses: {
    200: {
      description: 'How much was forgotten',
      content: {
        'application/json': { schema: z.object({ forgotten: z.number().int().nonnegative() }) },
      },
    },
    401: {
      description: 'Nobody is signed in',
      content: { 'application/json': { schema: HistoryError } },
    },
  },
});

const summariseHistoryRoute = createRoute({
  method: 'get',
  path: '/api/history/summary',
  tags: ['History'],
  summary: 'Sum up what this profile has watched, heard and read',
  description:
    'Adds up this profile’s history over the last week, month or year, or over all time. Films, series and anime: how long it spent watching, the films and episodes it finished, how many series it watched and the genre it watched longest. Music: how long it listened, how many plays, and the artist and album it played most. Books and audiobooks: the books it finished and is still reading, the audiobooks it finished, how long it listened and the author it read or heard most. Only what the account can still reach is counted. Viewings older than a year are kept as a tally for each title, so all time still counts them.',
  request: {
    query: z.object({ range: HistorySummaryRangeSchema.default('year') }),
  },
  responses: {
    200: {
      description: 'What was watched, summed up',
      content: {
        'application/json': { schema: HistorySummarySchema.openapi('HistorySummary') },
      },
    },
    401: {
      description: 'Nobody is signed in',
      content: { 'application/json': { schema: HistoryError } },
    },
  },
});

export {
  listHistoryRoute,
  forgetViewingRoute,
  forgetTitleRoute,
  forgetHistoryRoute,
  summariseHistoryRoute,
};
