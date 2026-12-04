import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  AudiobookDiscoverySchema,
  AudiobookRequestKeySchema,
} from '@ValenceContracts/schemas/AudiobookDiscovery';
import { AUDIOBOOK_FOLLOW_KINDS } from '@ValenceContracts/constants/AUDIOBOOK_FOLLOW_KINDS';
import { AUDIOBOOK_HIDDEN_KINDS } from '@ValenceContracts/constants/AUDIOBOOK_HIDDEN_KINDS';
import {
  AudiobookFollowSchema,
  AudiobookHiddenSchema,
  AudiobookPreferencesSchema,
} from '@ValenceContracts/schemas/AudiobookPreferences';

const AudiobookDiscoveryError = RefusalSchema.openapi('AudiobookDiscoveryError');

const nobody = {
  description: 'Nobody is signed in',
  content: { 'application/json': { schema: AudiobookDiscoveryError } },
};

const discoverAudiobooksRoute = createRoute({
  method: 'get',
  path: '/api/books/discover',
  tags: ['Books'],
  summary: 'Audiobooks to listen to next, worked out from what this profile has listened to',
  responses: {
    200: {
      description: 'The shelves',
      content: {
        'application/json': { schema: AudiobookDiscoverySchema.openapi('AudiobookDiscovery') },
      },
    },
    401: nobody,
  },
});

const audiobookRequestKeyRoute = createRoute({
  method: 'get',
  path: '/api/books/discover/request-key',
  tags: ['Books'],
  summary: 'The Open Library work a discovered audiobook is asked for by',
  request: {
    query: z.object({
      title: z.string().trim().min(1).max(300),
      author: z.string().trim().min(1).max(300).optional(),
    }),
  },
  responses: {
    200: {
      description: 'The work, or null where Open Library has none',
      content: {
        'application/json': { schema: AudiobookRequestKeySchema.openapi('AudiobookRequestKey') },
      },
    },
    401: nobody,
  },
});

const audiobookPreferencesRoute = createRoute({
  method: 'get',
  path: '/api/books/discover/preferences',
  tags: ['Books'],
  summary: 'The series and authors this profile follows, and what it does not want suggested',
  responses: {
    200: {
      description: 'The preferences',
      content: {
        'application/json': {
          schema: AudiobookPreferencesSchema.openapi('AudiobookPreferences'),
        },
      },
    },
    401: nobody,
  },
});

const followAudiobooksRoute = createRoute({
  method: 'put',
  path: '/api/books/discover/follows',
  tags: ['Books'],
  summary: 'Follow a series or an author',
  request: {
    body: {
      content: { 'application/json': { schema: AudiobookFollowSchema.openapi('AudiobookFollow') } },
    },
  },
  responses: { 204: { description: 'Followed' }, 401: nobody },
});

const unfollowAudiobooksRoute = createRoute({
  method: 'delete',
  path: '/api/books/discover/follows/{kind}/{key}',
  tags: ['Books'],
  summary: 'Stop following a series or an author',
  request: {
    params: z.object({ kind: z.enum(AUDIOBOOK_FOLLOW_KINDS), key: z.string().min(1).max(255) }),
  },
  responses: { 204: { description: 'No longer followed' }, 401: nobody },
});

const hideAudiobooksRoute = createRoute({
  method: 'put',
  path: '/api/books/discover/hidden',
  tags: ['Books'],
  summary: 'Stop suggesting a book, or anything by an author, narrator or in a genre',
  request: {
    body: {
      content: { 'application/json': { schema: AudiobookHiddenSchema.openapi('AudiobookHidden') } },
    },
  },
  responses: { 204: { description: 'Hidden' }, 401: nobody },
});

const unhideAudiobooksRoute = createRoute({
  method: 'delete',
  path: '/api/books/discover/hidden/{kind}/{key}',
  tags: ['Books'],
  summary: 'Suggest something hidden again',
  request: {
    params: z.object({ kind: z.enum(AUDIOBOOK_HIDDEN_KINDS), key: z.string().min(1).max(255) }),
  },
  responses: { 204: { description: 'Suggested again' }, 401: nobody },
});

export {
  audiobookPreferencesRoute,
  audiobookRequestKeyRoute,
  discoverAudiobooksRoute,
  followAudiobooksRoute,
  hideAudiobooksRoute,
  unfollowAudiobooksRoute,
  unhideAudiobooksRoute,
};
