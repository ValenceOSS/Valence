import { createRoute, z } from '@hono/zod-openapi';
import {
  ChapterSettingsSchema,
  ChapterSetupSchema,
} from '@ValenceContracts/schemas/ChapterSettings';
import {
  ChapterTitlesSchema,
  SaveChapterTitlesSchema,
} from '@ValenceContracts/schemas/ChapterTitles';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';

const Refused = RefusalSchema.openapi('ChapterTitlesError');

const Titles = ChapterTitlesSchema.openapi('ChapterTitles');

const SaveTitles = SaveChapterTitlesSchema.openapi('SaveChapterTitles');

const Setup = ChapterSetupSchema.openapi('ChapterSetup');

const refused = (description: string) => ({
  description,
  content: { 'application/json': { schema: Refused } },
});

const titles = {
  description: 'The chapters as everybody sees them, and where they come from',
  content: { 'application/json': { schema: Titles } },
};

const bookParams = z.object({ bookId: z.string().uuid() });

const mediaParams = z.object({ mediaId: z.string().uuid() });

const change = { content: { 'application/json': { schema: SaveTitles } } };

const readBookChapterTitlesRoute = createRoute({
  method: 'get',
  path: '/api/books/{bookId}/chapter-titles',
  tags: ['Books'],
  summary: 'Read an audiobook’s chapters for editing, and where they come from',
  request: { params: bookParams },
  responses: { 200: titles, 404: refused('No such audiobook, or not for this person to change') },
});

const saveBookChapterTitlesRoute = createRoute({
  method: 'put',
  path: '/api/books/{bookId}/chapter-titles',
  tags: ['Books'],
  summary: 'Edit an audiobook’s chapters by hand, or choose which found ones it uses',
  request: { params: bookParams, body: change },
  responses: {
    200: titles,
    404: refused('No such audiobook, or not for this person to change'),
    409: refused('The chapters are out of order, or one starts after the end'),
  },
});

const readMediaChapterTitlesRoute = createRoute({
  method: 'get',
  path: '/api/media/{mediaId}/chapter-titles',
  tags: ['Playback'],
  summary: 'Read a film or episode’s chapters for editing, and where they come from',
  request: { params: mediaParams },
  responses: { 200: titles, 404: refused('No such item, or not for this person to change') },
});

const saveMediaChapterTitlesRoute = createRoute({
  method: 'put',
  path: '/api/media/{mediaId}/chapter-titles',
  tags: ['Playback'],
  summary: 'Edit a film or episode’s chapters by hand, or choose which chapters it uses',
  request: { params: mediaParams, body: change },
  responses: {
    200: titles,
    404: refused('No such item, or not for this person to change'),
    409: refused('The chapters are out of order, or one starts after the end'),
  },
});

const readChapterSetupRoute = createRoute({
  method: 'get',
  path: '/api/admin/chapters',
  tags: ['Admin'],
  summary: 'Read how chapter titles are found, and whether Whisper is there to listen for them',
  responses: {
    200: {
      description: 'The chapter settings',
      content: { 'application/json': { schema: Setup } },
    },
    403: refused('Chapter settings are for administrators who may change the server settings'),
  },
});

const saveChapterSetupRoute = createRoute({
  method: 'put',
  path: '/api/admin/chapters',
  tags: ['Admin'],
  summary: 'Change how chapter titles are found, and look for those still missing',
  request: {
    body: {
      content: {
        'application/json': { schema: ChapterSettingsSchema.openapi('ChapterSettings') },
      },
    },
  },
  responses: {
    200: {
      description: 'The chapter settings as saved',
      content: { 'application/json': { schema: Setup } },
    },
    403: refused('Chapter settings are for administrators who may change the server settings'),
  },
});

export {
  readBookChapterTitlesRoute,
  readChapterSetupRoute,
  readMediaChapterTitlesRoute,
  saveBookChapterTitlesRoute,
  saveChapterSetupRoute,
  saveMediaChapterTitlesRoute,
};
