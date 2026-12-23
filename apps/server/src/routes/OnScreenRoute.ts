import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import { OnScreenSchema } from '@ValenceContracts/schemas/OnScreen';

const OnScreenError = RefusalSchema.openapi('OnScreenError');

const readOnScreenRoute = createRoute({
  method: 'get',
  path: '/api/media/{mediaId}/on-screen',
  tags: ['Playback'],
  summary: 'List who appears in an item and which songs play in it, and when',
  request: { params: z.object({ mediaId: z.string().uuid() }) },
  responses: {
    200: {
      description:
        'The cast seen and the songs heard, or none where finding them is off or not done yet',
      content: { 'application/json': { schema: OnScreenSchema.openapi('OnScreen') } },
    },
    401: {
      description: 'Nobody is signed in',
      content: { 'application/json': { schema: OnScreenError } },
    },
    404: {
      description: 'No such media item',
      content: { 'application/json': { schema: OnScreenError } },
    },
  },
});

export { readOnScreenRoute };
