import { createRoute } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  HomePreferencesChangeSchema,
  HomePreferencesSchema,
} from '@ValenceContracts/schemas/HomePreferences';

const HomePreferences = HomePreferencesSchema.openapi('HomePreferences');

const NOT_WATCHING = {
  description: 'Nobody is signed in, or no profile is watching',
  content: { 'application/json': { schema: RefusalSchema } },
};

const readHomePreferencesRoute = createRoute({
  method: 'get',
  path: '/api/home-preferences',
  tags: ['Library'],
  summary: 'Read what this profile keeps off its home page',
  description:
    'The libraries and genres the profile watching keeps off its home page. They stay everywhere else: in their library, in search and on their own pages.',
  responses: {
    200: {
      description: 'What this profile keeps off its home page',
      content: { 'application/json': { schema: HomePreferences } },
    },
    401: NOT_WATCHING,
  },
});

const changeHomePreferencesRoute = createRoute({
  method: 'patch',
  path: '/api/home-preferences',
  tags: ['Library'],
  summary: 'Change what this profile keeps off its home page',
  description: 'Each list sent replaces the one kept; a list not sent stays as it was.',
  request: {
    body: { content: { 'application/json': { schema: HomePreferencesChangeSchema } } },
  },
  responses: {
    200: {
      description: 'What this profile now keeps off its home page',
      content: { 'application/json': { schema: HomePreferences } },
    },
    401: NOT_WATCHING,
  },
});

export { changeHomePreferencesRoute, readHomePreferencesRoute };
