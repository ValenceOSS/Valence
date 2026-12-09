import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  BookListeningListSchema,
  ListeningProgressAnswerSchema,
  SaveListeningProgressSchema,
} from '@ValenceContracts/schemas/Book';
import {
  BookStandingListSchema,
  BookStandingSchema,
  SaveBookStandingSchema,
} from '@ValenceContracts/schemas/BookStanding';

const ListeningError = RefusalSchema.openapi('ListeningError');

const json = <Schema extends z.ZodType>(description: string, schema: Schema) => ({
  description,
  content: { 'application/json': { schema } },
});

const BookParams = z.object({ bookId: z.string().uuid() });

const streamChapterAudioRoute = createRoute({
  method: 'get',
  path: '/api/books/{bookId}/chapters/{chapterId}/audio',
  tags: ['Books'],
  summary: 'Listen to one of an audiobook’s tracks, from anywhere in it',
  request: { params: z.object({ bookId: z.string().uuid(), chapterId: z.string().uuid() }) },
  responses: {
    200: { description: 'The track' },
    206: { description: 'Part of the track' },
    401: json('Not signed in', ListeningError),
    404: json('No such track to listen to', ListeningError),
  },
});

const saveListeningRoute = createRoute({
  method: 'put',
  path: '/api/books/{bookId}/listening',
  tags: ['Books'],
  summary: 'Say where somebody has got to in an audiobook',
  request: {
    params: BookParams,
    body: {
      content: { 'application/json': { schema: SaveListeningProgressSchema } },
      required: true,
    },
  },
  responses: {
    204: { description: 'Kept' },
    401: json('Not signed in', ListeningError),
    404: json('No such track in that book', ListeningError),
  },
});

const readListeningRoute = createRoute({
  method: 'get',
  path: '/api/books/{bookId}/listening',
  tags: ['Books'],
  summary: 'Where somebody has got to in an audiobook',
  request: { params: BookParams },
  responses: {
    200: json('Where they are, or nothing', ListeningProgressAnswerSchema),
    401: json('Not signed in', ListeningError),
  },
});

const listListeningRoute = createRoute({
  method: 'get',
  path: '/api/listening',
  tags: ['Books'],
  summary: 'The audiobooks somebody is partway through, the latest first',
  request: {
    query: z.object({ limit: z.coerce.number().int().positive().max(100).default(20) }),
  },
  responses: {
    200: json('What they are listening to', BookListeningListSchema),
    401: json('Not signed in', ListeningError),
  },
});

const forgetListeningRoute = createRoute({
  method: 'delete',
  path: '/api/books/{bookId}/listening',
  tags: ['Books'],
  summary: 'Forget where somebody had got to in an audiobook',
  request: { params: BookParams },
  responses: {
    204: { description: 'Forgotten' },
    401: json('Not signed in', ListeningError),
  },
});

const listBookStandingsRoute = createRoute({
  method: 'get',
  path: '/api/book-standings',
  tags: ['Books'],
  summary: 'Where this profile has left its books',
  description:
    'Each book it finished, put aside for later (with why, and how far in), or took out of the rows of what it is partway through. A book with no standing goes by its progress.',
  responses: {
    200: json('The standings, the latest first', BookStandingListSchema),
    401: json('Not signed in', ListeningError),
  },
});

const saveBookStandingRoute = createRoute({
  method: 'put',
  path: '/api/books/{bookId}/standing',
  tags: ['Books'],
  summary: 'Mark a book finished, put it aside for later, or take it out of the rows',
  request: {
    params: BookParams,
    body: {
      content: { 'application/json': { schema: SaveBookStandingSchema } },
      required: true,
    },
  },
  responses: {
    200: json('The standing kept', BookStandingSchema),
    401: json('Not signed in', ListeningError),
    404: json('No such book', ListeningError),
  },
});

const forgetBookStandingRoute = createRoute({
  method: 'delete',
  path: '/api/books/{bookId}/standing',
  tags: ['Books'],
  summary: 'Take a book back up, so it goes by its progress again',
  request: { params: BookParams },
  responses: {
    204: { description: 'Forgotten' },
    401: json('Not signed in', ListeningError),
  },
});

export {
  forgetBookStandingRoute,
  listBookStandingsRoute,
  saveBookStandingRoute,
  forgetListeningRoute,
  listListeningRoute,
  readListeningRoute,
  saveListeningRoute,
  streamChapterAudioRoute,
};
