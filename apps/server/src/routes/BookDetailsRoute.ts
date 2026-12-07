import { createRoute, z } from '@hono/zod-openapi';
import { BookAboutSchema } from '@ValenceContracts/schemas/BookAbout';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';

const DetailsError = RefusalSchema.openapi('BookDetailsError');

const bookDetailsRoute = createRoute({
  method: 'get',
  path: '/api/book-details',
  tags: ['Books'],
  summary:
    'Read what is known of a book — its author, rating and the books like it — from Audible or Hardcover, and Open Library only where neither has it',
  request: {
    query: z.object({
      bookId: z.string().uuid().optional(),
      title: z.string().trim().min(1).max(300).optional(),
      author: z.string().trim().min(1).max(200).optional(),
      heard: z.enum(['true', 'false']).optional(),
    }),
  },
  responses: {
    200: {
      description: 'What is known, or nothing',
      content: { 'application/json': { schema: BookAboutSchema.nullable() } },
    },
    400: {
      description: 'Neither a book nor a title was named',
      content: { 'application/json': { schema: DetailsError } },
    },
    401: {
      description: 'Nobody is signed in',
      content: { 'application/json': { schema: DetailsError } },
    },
  },
});

export { bookDetailsRoute };
