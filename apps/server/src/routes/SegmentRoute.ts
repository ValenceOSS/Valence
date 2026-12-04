import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import { SEGMENT_KINDS, SEGMENT_SOURCES } from '@ValenceContracts/schemas/MediaSegment';
import {
  SegmentMarkerListSchema,
  SetSegmentMarkerSchema,
} from '@ValenceContracts/schemas/SegmentMarker';

const SegmentError = RefusalSchema.openapi('SegmentError');

const SegmentSchema = z
  .object({
    kind: z.enum(SEGMENT_KINDS),
    startSeconds: z.number(),
    endSeconds: z.number(),
    source: z.enum(SEGMENT_SOURCES),
  })
  .openapi('MediaSegment');

const SegmentListSchema = z.object({ segments: z.array(SegmentSchema) }).openapi('SegmentList');

const listSegmentsRoute = createRoute({
  method: 'get',
  path: '/api/media/{mediaId}/segments',
  tags: ['Playback'],
  summary: 'List the intro, recap and credits ranges known for an item',
  request: { params: z.object({ mediaId: z.string().uuid() }) },
  responses: {
    200: {
      description: 'What is known about this item',
      content: { 'application/json': { schema: SegmentListSchema } },
    },
    404: {
      description: 'No such media item',
      content: { 'application/json': { schema: SegmentError } },
    },
  },
});

const ChapterListSchema = z
  .object({
    chapters: z.array(
      z
        .object({
          title: z.string().nullable(),
          startSeconds: z.number(),
          endSeconds: z.number(),
        })
        .openapi('VideoChapter'),
    ),
  })
  .openapi('ChapterList');

const listChaptersRoute = createRoute({
  method: 'get',
  path: '/api/media/{mediaId}/chapters',
  tags: ['Playback'],
  summary: 'List the chapters an item’s file marks, with their names where it gives them',
  request: { params: z.object({ mediaId: z.string().uuid() }) },
  responses: {
    200: {
      description: 'The chapters, in order, or none where the file marks none',
      content: { 'application/json': { schema: ChapterListSchema } },
    },
    404: {
      description: 'No such media item',
      content: { 'application/json': { schema: SegmentError } },
    },
  },
});

const SegmentMarkerList = SegmentMarkerListSchema.openapi('SegmentMarkerList');

const SetSegmentMarker = SetSegmentMarkerSchema.openapi('SetSegmentMarker');

const markerParams = z.object({ mediaId: z.string().uuid(), kind: z.enum(SEGMENT_KINDS) });

const markersAnswer = {
  description: 'Every kind of stretch of the item: what detection found, and what was set by hand',
  content: { 'application/json': { schema: SegmentMarkerList } },
};

const noSuchItem = {
  description: 'No such media item, or the account may not change it',
  content: { 'application/json': { schema: SegmentError } },
};

const listSegmentMarkersRoute = createRoute({
  method: 'get',
  path: '/api/media/{mediaId}/segments/markers',
  tags: ['Playback'],
  summary: 'List what was detected and what was set by hand for each kind of stretch of an item',
  request: { params: z.object({ mediaId: z.string().uuid() }) },
  responses: { 200: markersAnswer, 404: noSuchItem },
});

const setSegmentMarkerRoute = createRoute({
  method: 'put',
  path: '/api/media/{mediaId}/segments/markers/{kind}',
  tags: ['Playback'],
  summary: 'Set by hand where an item’s intro, recap, credits or preview runs, or that it has none',
  request: {
    params: markerParams,
    body: { content: { 'application/json': { schema: SetSegmentMarker } } },
  },
  responses: {
    200: markersAnswer,
    400: {
      description: 'The stretch ends before it starts, or past the end of the item',
      content: { 'application/json': { schema: SegmentError } },
    },
    404: noSuchItem,
  },
});

const clearSegmentMarkerRoute = createRoute({
  method: 'delete',
  path: '/api/media/{mediaId}/segments/markers/{kind}',
  tags: ['Playback'],
  summary: 'Forget what was set by hand for a kind of stretch, going back to what was detected',
  request: {
    params: markerParams,
    query: z.object({ wholeSeason: z.enum(['true', 'false']).default('false') }),
  },
  responses: { 200: markersAnswer, 404: noSuchItem },
});

export {
  ChapterListSchema,
  SegmentListSchema,
  clearSegmentMarkerRoute,
  listChaptersRoute,
  listSegmentMarkersRoute,
  listSegmentsRoute,
  setSegmentMarkerRoute,
};
