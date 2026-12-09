import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  MyRadioSchema,
  NewRadioStationSchema,
  RadioBrowseSchema,
  RadioIconAddressSchema,
  RadioNowPlayingSchema,
  RadioPlaylistSchema,
  RadioStationReadSchema,
  RadioStationSchema,
  RadioStationsSchema,
} from '@ValenceContracts/schemas/RadioStation';

const RadioError = RefusalSchema.openapi('RadioError');

const RadioStation = RadioStationSchema.openapi('RadioStation');

const RadioStationSent = RadioStationReadSchema.openapi('RadioStationSent');

/**
 * Describes a refusal one of these routes answers with.
 *
 * @param description - What the refusal means.
 * @returns The response's description.
 */
const refused = (description: string) => ({
  description,
  content: { 'application/json': { schema: RadioError } },
});

const myRadioRoute = createRoute({
  method: 'get',
  path: '/api/radio/mine',
  tags: ['Radio'],
  summary: 'The stations this profile favourited, played lately and added itself',
  responses: {
    200: {
      description: 'The stations',
      content: { 'application/json': { schema: MyRadioSchema.openapi('MyRadio') } },
    },
    401: refused('Nobody is signed in'),
  },
});

const searchRadioRoute = createRoute({
  method: 'get',
  path: '/api/radio/stations',
  tags: ['Radio'],
  summary: 'Radio stations from the open directory, by name, country or genre',
  request: {
    query: z.object({
      query: z.string().max(200).optional(),
      country: z.string().length(2).optional(),
      tag: z.string().max(60).optional(),
      order: z.enum(['clickcount', 'votes', 'trend']).default('clickcount'),
      page: z.coerce.number().int().min(1).max(50).default(1),
    }),
  },
  responses: {
    200: {
      description: 'The stations found',
      content: { 'application/json': { schema: RadioStationsSchema.openapi('RadioStations') } },
    },
    401: refused('Nobody is signed in'),
  },
});

const browseRadioRoute = createRoute({
  method: 'get',
  path: '/api/radio/browse',
  tags: ['Radio'],
  summary: 'The genres and countries radio stations can be browsed by',
  responses: {
    200: {
      description: 'The genres and countries',
      content: { 'application/json': { schema: RadioBrowseSchema.openapi('RadioBrowse') } },
    },
    401: refused('Nobody is signed in'),
  },
});

const favouriteRadioRoute = createRoute({
  method: 'put',
  path: '/api/radio/favourites',
  tags: ['Radio'],
  summary: 'Favourite a station, or stop',
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({ station: RadioStationSent, isFavourite: z.boolean() }),
        },
      },
    },
  },
  responses: {
    204: { description: 'Done' },
    401: refused('Nobody is signed in'),
  },
});

const playedRadioRoute = createRoute({
  method: 'post',
  path: '/api/radio/played',
  tags: ['Radio'],
  summary: 'Note a station as played just now',
  request: { body: { content: { 'application/json': { schema: RadioStationSent } } } },
  responses: {
    204: { description: 'Done' },
    401: refused('Nobody is signed in'),
  },
});

const addRadioRoute = createRoute({
  method: 'post',
  path: '/api/radio/own',
  tags: ['Radio'],
  summary: 'Add a station of this profile’s own by its address',
  request: {
    body: {
      content: { 'application/json': { schema: NewRadioStationSchema.openapi('NewRadioStation') } },
    },
  },
  responses: {
    201: { description: 'The station', content: { 'application/json': { schema: RadioStation } } },
    401: refused('Nobody is signed in'),
  },
});

const importRadioRoute = createRoute({
  method: 'post',
  path: '/api/radio/own/import',
  tags: ['Radio'],
  summary: 'Add the stations of an M3U or PLS file as this profile’s own',
  request: {
    body: {
      content: { 'application/json': { schema: RadioPlaylistSchema.openapi('RadioPlaylist') } },
    },
  },
  responses: {
    200: {
      description: 'The stations added',
      content: { 'application/json': { schema: RadioStationsSchema } },
    },
    401: refused('Nobody is signed in'),
  },
});

const dropRadioRoute = createRoute({
  method: 'delete',
  path: '/api/radio/stations/{key}',
  tags: ['Radio'],
  summary: 'Forget a station this profile kept',
  request: { params: z.object({ key: z.string().min(1).max(255) }) },
  responses: {
    204: { description: 'Done' },
    401: refused('Nobody is signed in'),
  },
});

const radioNowRoute = createRoute({
  method: 'get',
  path: '/api/radio/now',
  tags: ['Radio'],
  summary: 'What a station being played through the server says is on',
  request: { query: z.object({ url: z.string().url().max(2000) }) },
  responses: {
    200: {
      description: 'What is on, where the station says',
      content: { 'application/json': { schema: RadioNowPlayingSchema.openapi('RadioNowPlaying') } },
    },
    401: refused('Nobody is signed in'),
  },
});

const radioIconAddressRoute = createRoute({
  method: 'put',
  path: '/api/radio/stations/{key}/icon-address',
  tags: ['Radio'],
  summary: 'Give a station an icon from an image address',
  description:
    'For everyone, which needs the permission to edit the library, or for this profile alone. It is drawn in place of the logo the station came with, which is kept and survives refreshes of the directory.',
  request: {
    params: z.object({ key: z.string().min(1).max(255) }),
    body: { content: { 'application/json': { schema: RadioIconAddressSchema } }, required: true },
  },
  responses: {
    204: { description: 'Given' },
    401: refused('Nobody is signed in'),
    403: refused('Only an administrator gives a station an icon for everyone'),
  },
});

export {
  addRadioRoute,
  browseRadioRoute,
  dropRadioRoute,
  favouriteRadioRoute,
  importRadioRoute,
  myRadioRoute,
  playedRadioRoute,
  radioIconAddressRoute,
  radioNowRoute,
  searchRadioRoute,
};
