import { createRoute } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import { GifCategoriesSchema, GifPageSchema, GifSearchSchema } from '@ValenceContracts/schemas/Gif';

const GifError = RefusalSchema.openapi('GifError');

const NOT_SIGNED_IN = {
  description: 'Nobody is signed in',
  content: { 'application/json': { schema: GifError } },
};

const UNREACHABLE = {
  description: 'GIFs are off on this server, or KLIPY could not be reached',
  content: { 'application/json': { schema: GifError } },
};

const listGifCategoriesRoute = createRoute({
  method: 'get',
  path: '/api/gifs/categories',
  tags: ['Profiles'],
  summary: 'Read whether GIFs can be chosen as a picture here, and the categories to start from',
  responses: {
    200: {
      description: 'Whether an administrator gave a KLIPY key, and its categories when they did',
      content: { 'application/json': { schema: GifCategoriesSchema.openapi('GifCategories') } },
    },
    401: NOT_SIGNED_IN,
  },
});

const searchGifsRoute = createRoute({
  method: 'get',
  path: '/api/gifs',
  tags: ['Profiles'],
  summary: 'Search KLIPY for a GIF to use as a picture, or read what is trending',
  request: { query: GifSearchSchema },
  responses: {
    200: {
      description: 'One page of GIFs',
      content: { 'application/json': { schema: GifPageSchema.openapi('GifPage') } },
    },
    401: NOT_SIGNED_IN,
    503: UNREACHABLE,
  },
});

export { listGifCategoriesRoute, searchGifsRoute };
