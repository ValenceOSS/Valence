import {
  LiveGuideOffsetAnswerSchema,
  LiveGuideOffsetChangeSchema,
} from '@ValenceContracts/schemas/LiveGuideOffset';
import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  LiveGuideChangeSchema,
  LiveSourceChangeSchema,
  LiveGuideSchema,
  LiveSourceSchema,
  LiveSourcesSchema,
  LiveStreamSchema,
  LiveRecordingAskSchema,
  LiveRecordingsSchema,
  NewLiveSourceSchema,
  XtreamAccountSchema,
  XtreamCategoriesSchema,
  XtreamLoginSchema,
} from '@ValenceContracts/schemas/LiveTv';
import { IptvOrgCatalogueSchema } from '@ValenceContracts/schemas/IptvOrgCatalogue';

const LiveTvError = RefusalSchema.openapi('LiveTvError');

const LiveSource = LiveSourceSchema.openapi('LiveSource');

const IdParams = z.object({ id: z.string().uuid() });

/**
 * Describes a refusal one of these routes answers with.
 *
 * @param description - What the refusal means.
 * @returns The response's description.
 */
const refused = (description: string) => ({
  description,
  content: { 'application/json': { schema: LiveTvError } },
});

const listLiveSourcesRoute = createRoute({
  method: 'get',
  path: '/api/live/sources',
  tags: ['Live TV'],
  summary: 'Every live TV source an admin has added',
  responses: {
    200: {
      description: 'The sources',
      content: { 'application/json': { schema: LiveSourcesSchema.openapi('LiveSources') } },
    },
    403: refused('Not allowed to change the server’s settings'),
  },
});

const addLiveSourceRoute = createRoute({
  method: 'post',
  path: '/api/live/sources',
  tags: ['Live TV'],
  summary: 'Add a stream, a playlist by address or file, or a tuner, and read its channels',
  request: {
    body: {
      content: { 'application/json': { schema: NewLiveSourceSchema.openapi('NewLiveSource') } },
    },
  },
  responses: {
    201: {
      description: 'The source, as first read',
      content: { 'application/json': { schema: LiveSource } },
    },
    403: refused('Not allowed to change the server’s settings'),
  },
});

const removeLiveSourceRoute = createRoute({
  method: 'delete',
  path: '/api/live/sources/{id}',
  tags: ['Live TV'],
  summary: 'Remove a source, its channels and its guide',
  request: { params: IdParams },
  responses: {
    204: { description: 'Removed' },
    403: refused('Not allowed to change the server’s settings'),
    404: refused('No such source'),
  },
});

const refreshLiveSourceRoute = createRoute({
  method: 'post',
  path: '/api/live/sources/{id}/refresh',
  tags: ['Live TV'],
  summary: 'Read a source’s channels and guide again now',
  request: { params: IdParams },
  responses: {
    200: {
      description: 'The source, as read now',
      content: { 'application/json': { schema: LiveSource } },
    },
    403: refused('Not allowed to change the server’s settings'),
    404: refused('No such source'),
  },
});

const XtreamCategories = XtreamCategoriesSchema.openapi('XtreamCategories');

const xtreamCategoriesRoute = createRoute({
  method: 'post',
  path: '/api/live/xtream/categories',
  tags: ['Live TV'],
  summary: 'Sign in to an Xtream provider and list its live categories, before adding it',
  request: {
    body: { content: { 'application/json': { schema: XtreamLoginSchema } } },
  },
  responses: {
    200: {
      description:
        'The account and the provider’s live categories, with how many channels are in each',
      content: { 'application/json': { schema: XtreamCategories } },
    },
    403: refused('Not allowed to change the server’s settings'),
    502: refused('The provider refused the account or could not be read'),
  },
});

const liveSourceCategoriesRoute = createRoute({
  method: 'get',
  path: '/api/live/sources/{id}/categories',
  tags: ['Live TV'],
  summary: 'List an Xtream source’s live categories, with the ones it keeps',
  request: { params: IdParams },
  responses: {
    200: {
      description: 'The account, the provider’s live categories, and the ones this source keeps',
      content: { 'application/json': { schema: XtreamCategories } },
    },
    403: refused('Not allowed to change the server’s settings'),
    404: refused('No such Xtream source'),
    502: refused('The provider refused the account or could not be read'),
  },
});

const xtreamAccountRoute = createRoute({
  method: 'get',
  path: '/api/live/sources/{id}/account',
  tags: ['Live TV'],
  summary: 'Ask an Xtream source’s provider about its account now, with the streams it has open',
  request: { params: IdParams },
  responses: {
    200: {
      description: 'The account as the provider gives it now',
      content: { 'application/json': { schema: XtreamAccountSchema.openapi('XtreamAccount') } },
    },
    403: refused('Not allowed to change the server’s settings'),
    404: refused('No such Xtream source'),
    502: refused('The provider refused the account or could not be read'),
  },
});

const liveRecordingsRoute = createRoute({
  method: 'get',
  path: '/api/live/channels/{id}/recordings',
  tags: ['Live TV'],
  summary: 'The earlier programmes of a channel that can be caught up on, newest first',
  request: { params: IdParams },
  responses: {
    200: {
      description: 'The programmes the provider keeps',
      content: { 'application/json': { schema: LiveRecordingsSchema.openapi('LiveRecordings') } },
    },
    401: refused('Nobody is signed in'),
    403: refused('The channel is for adults, and this profile has an age limit'),
    404: refused('No such channel, or one with nothing to catch up on'),
    502: refused('The provider could not be read'),
  },
});

const watchLiveRecordingRoute = createRoute({
  method: 'post',
  path: '/api/live/channels/{id}/recordings/watch',
  tags: ['Live TV'],
  summary: 'Where to play an earlier programme of a channel from, through this server',
  request: {
    params: IdParams,
    body: { content: { 'application/json': { schema: LiveRecordingAskSchema } } },
  },
  responses: {
    200: {
      description: 'The recording’s address, which plays from its start and can be sought through',
      content: { 'application/json': { schema: LiveStreamSchema } },
    },
    400: refused('That programme can’t be caught up on'),
    401: refused('Nobody is signed in'),
    403: refused(
      'The channel is for adults and this profile has an age limit, or its screen time is up',
    ),
    404: refused('No such channel, or one with nothing to catch up on'),
    502: refused('The recording could not be started'),
  },
});

const changeLiveGuideRoute = createRoute({
  method: 'put',
  path: '/api/live/sources/{id}/guide',
  tags: ['Live TV'],
  summary: 'Change the guides a source reads what is on from, and read it again',
  request: {
    params: IdParams,
    body: { content: { 'application/json': { schema: LiveGuideChangeSchema } } },
  },
  responses: {
    200: {
      description: 'The source, as read now',
      content: { 'application/json': { schema: LiveSource } },
    },
    403: refused('Not allowed to change the server’s settings'),
    404: refused('No such source'),
  },
});

const changeLiveSourceRoute = createRoute({
  method: 'patch',
  path: '/api/live/sources/{id}',
  tags: ['Live TV'],
  summary: 'Rename a source, or change where it reads its channels from and read it again',
  request: {
    params: IdParams,
    body: { content: { 'application/json': { schema: LiveSourceChangeSchema } } },
  },
  responses: {
    200: {
      description: 'The source, as read now',
      content: { 'application/json': { schema: LiveSource } },
    },
    400: refused('The address can’t be read'),
    403: refused('Not allowed to change the server’s settings'),
    404: refused('No such source'),
  },
});

const iptvOrgCatalogueRoute = createRoute({
  method: 'get',
  path: '/api/live/iptv-org',
  tags: ['Live TV'],
  summary: 'The countries and categories iptv-org publishes playlists for',
  responses: {
    200: {
      description: 'What can be added from iptv-org',
      content: {
        'application/json': { schema: IptvOrgCatalogueSchema.openapi('IptvOrgCatalogue') },
      },
    },
    403: refused('Not allowed to change the server’s settings'),
    502: refused('iptv-org could not be reached'),
  },
});

const liveGuideRoute = createRoute({
  method: 'get',
  path: '/api/live/guide',
  tags: ['Live TV'],
  summary: 'Every channel, and what is on each between two times',
  request: {
    query: z.object({
      from: z.string().datetime().optional(),
      until: z.string().datetime().optional(),
    }),
  },
  responses: {
    200: {
      description: 'The channels and their programmes',
      content: { 'application/json': { schema: LiveGuideSchema.openapi('LiveGuide') } },
    },
    401: refused('Nobody is signed in'),
  },
});

const keepLiveChannelRoute = createRoute({
  method: 'put',
  path: '/api/live/channels/{id}/favourite',
  tags: ['Live TV'],
  summary: 'Keep a channel as a favourite',
  request: { params: IdParams },
  responses: {
    204: { description: 'Kept' },
    401: refused('Nobody is signed in'),
    404: refused('No such channel'),
  },
});

const dropLiveChannelRoute = createRoute({
  method: 'delete',
  path: '/api/live/channels/{id}/favourite',
  tags: ['Live TV'],
  summary: 'Stop keeping a channel as a favourite',
  request: { params: IdParams },
  responses: {
    204: { description: 'Dropped' },
    401: refused('Nobody is signed in'),
  },
});

const watchLiveChannelRoute = createRoute({
  method: 'post',
  path: '/api/live/channels/{id}/watch',
  tags: ['Live TV'],
  summary: 'Where to play a channel from, through this server',
  description:
    'A JSON body may name what this player was playing before, as `{ "leaving": { "channelId", "startsAt"?, "endsAt"? } }`, so a provider that allows only so many streams gives that stream to this channel. Anything else in the body, or none, is ignored.',
  request: { params: IdParams },
  responses: {
    200: {
      description: 'The stream’s address',
      content: { 'application/json': { schema: LiveStreamSchema.openapi('LiveStream') } },
    },
    401: refused('Nobody is signed in'),
    403: refused(
      'The channel is for adults and this profile has an age limit, or its screen time is up',
    ),
    404: refused('No such channel'),
    502: refused('The channel could not be started'),
  },
});

const offsetLiveGuideRoute = createRoute({
  method: 'put',
  path: '/api/live/channels/{id}/guide-offset',
  tags: ['Live TV'],
  summary: 'Move a channel’s guide earlier or later, so what it says is on lines up with what is',
  description:
    'For this channel alone, every channel of its source, or every channel of its source reading the same guide. The programmes’ times are moved when the guide is read; nought minutes takes the correction away.',
  request: {
    params: IdParams,
    body: { content: { 'application/json': { schema: LiveGuideOffsetChangeSchema } } },
  },
  responses: {
    200: {
      description: 'How far the channel’s guide is moved now, in minutes',
      content: { 'application/json': { schema: LiveGuideOffsetAnswerSchema } },
    },
    403: refused('Not allowed to change the server’s settings'),
    404: refused('No such channel, or no guide of its own to move'),
  },
});

export {
  offsetLiveGuideRoute,
  addLiveSourceRoute,
  changeLiveSourceRoute,
  changeLiveGuideRoute,
  dropLiveChannelRoute,
  iptvOrgCatalogueRoute,
  keepLiveChannelRoute,
  listLiveSourcesRoute,
  liveGuideRoute,
  liveRecordingsRoute,
  liveSourceCategoriesRoute,
  refreshLiveSourceRoute,
  removeLiveSourceRoute,
  watchLiveChannelRoute,
  watchLiveRecordingRoute,
  xtreamAccountRoute,
  xtreamCategoriesRoute,
};
