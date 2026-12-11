import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  MyPodcastsSchema,
  PodcastDetailSchema,
  PodcastProgressSchema,
  PodcastShowsSchema,
} from '@ValenceContracts/schemas/Podcast';

import { PodcastGenreSchema } from '@ValenceContracts/schemas/PodcastGenre';

const PodcastError = RefusalSchema.openapi('PodcastError');

/**
 * Describes a refusal one of these routes answers with.
 *
 * @param description - What the refusal means.
 * @returns The response's description.
 */
const refused = (description: string) => ({
  description,
  content: { 'application/json': { schema: PodcastError } },
});

const Shows = PodcastShowsSchema.openapi('PodcastShows');

const KeyParams = z.object({ key: z.string().min(1).max(255) });

const searchPodcastsRoute = createRoute({
  method: 'get',
  path: '/api/podcasts/search',
  tags: ['Podcasts'],
  summary: 'Podcasts in Apple’s directory, by name',
  request: { query: z.object({ query: z.string().trim().min(1).max(200) }) },
  responses: {
    200: { description: 'The shows found', content: { 'application/json': { schema: Shows } } },
    401: refused('Nobody is signed in'),
  },
});

const topPodcastsRoute = createRoute({
  method: 'get',
  path: '/api/podcasts/top',
  tags: ['Podcasts'],
  summary:
    'The podcasts listened to most in this server’s country, of every kind or one, a page at a time',
  request: {
    query: z.object({
      page: z.coerce.number().int().min(0).max(200).default(0),
      genre: PodcastGenreSchema.optional(),
    }),
  },
  responses: {
    200: { description: 'The shows', content: { 'application/json': { schema: Shows } } },
    401: refused('Nobody is signed in'),
  },
});

const myPodcastsRoute = createRoute({
  method: 'get',
  path: '/api/podcasts/mine',
  tags: ['Podcasts'],
  summary: 'The shows this profile follows, the episodes it is partway through and the newest',
  responses: {
    200: {
      description: 'The shows and episodes',
      content: { 'application/json': { schema: MyPodcastsSchema.openapi('MyPodcasts') } },
    },
    401: refused('Nobody is signed in'),
  },
});

const podcastShowRoute = createRoute({
  method: 'get',
  path: '/api/podcasts/shows/{key}',
  tags: ['Podcasts'],
  summary: 'A show and its episodes, with how far this profile is through each',
  request: { params: KeyParams },
  responses: {
    200: {
      description: 'The show',
      content: { 'application/json': { schema: PodcastDetailSchema.openapi('PodcastDetail') } },
    },
    401: refused('Nobody is signed in'),
    404: refused('There is no such show, or its feed could not be read'),
  },
});

const followPodcastRoute = createRoute({
  method: 'put',
  path: '/api/podcasts/shows/{key}/follow',
  tags: ['Podcasts'],
  summary: 'Follow a show',
  request: { params: KeyParams },
  responses: {
    204: { description: 'Followed' },
    401: refused('Nobody is signed in'),
    404: refused('There is no such show'),
  },
});

const unfollowPodcastRoute = createRoute({
  method: 'delete',
  path: '/api/podcasts/shows/{key}/follow',
  tags: ['Podcasts'],
  summary: 'Stop following a show',
  request: { params: KeyParams },
  responses: {
    204: { description: 'No longer followed' },
    401: refused('Nobody is signed in'),
  },
});

const podcastProgressRoute = createRoute({
  method: 'put',
  path: '/api/podcasts/progress',
  tags: ['Podcasts'],
  summary: 'Keep how far this profile is through an episode',
  request: {
    body: {
      content: { 'application/json': { schema: PodcastProgressSchema.openapi('PodcastProgress') } },
    },
  },
  responses: {
    204: { description: 'Kept' },
    401: refused('Nobody is signed in'),
  },
});

export {
  followPodcastRoute,
  myPodcastsRoute,
  podcastProgressRoute,
  podcastShowRoute,
  searchPodcastsRoute,
  topPodcastsRoute,
  unfollowPodcastRoute,
};
