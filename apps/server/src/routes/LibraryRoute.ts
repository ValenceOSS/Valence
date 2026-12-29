import { TitleFieldSchema } from '@ValenceContracts/schemas/TitleEdit';
import {
  ArtworkChoicesSchema,
  ArtworkKindSchema,
  ChooseArtworkSchema,
} from '@ValenceContracts/schemas/ArtworkChoice';
import { MessageSchema } from '@ValenceI18n/MessageSchema';
import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import { HomeShelvesSchema } from '@ValenceContracts/schemas/HomeShelves';
import {
  LeaveOutRequestSchema,
  LeftOutChangeSchema,
  LeftOutSchema,
} from '@ValenceContracts/schemas/LeftOut';
import {
  LibrarySchema,
  UpdateLibraryRequestSchema,
  MediaSummarySchema,
  MediaDetailSchema,
  LibraryFacetsSchema,
  PreviewMomentSchema,
  LIBRARY_KINDS,
} from '@ValenceContracts/schemas/Library';
import {
  ShowListSchema as ShowListContract,
  ShowDetailSchema as ShowDetailContract,
  ComingUpSchema as ComingUpContract,
  UpNextSchema as UpNextContract,
} from '@ValenceContracts/schemas/Show';

const Library = LibrarySchema.openapi('Library');
const MediaSummary = MediaSummarySchema.openapi('MediaSummary');
const MediaDetail = MediaDetailSchema.openapi('MediaDetail');
const LibraryFacets = LibraryFacetsSchema.openapi('LibraryFacets');
const NotFound = RefusalSchema.openapi('LibraryNotFound');
const Forbidden = RefusalSchema.openapi('LibraryForbidden');

const ShowListSchema = ShowListContract.openapi('ShowList');
const ShowDetailSchema = ShowDetailContract.openapi('ShowDetail');
const ComingUpSchema = ComingUpContract.openapi('ComingUp');
const UpNextSchema = UpNextContract.openapi('UpNext');

const CreateLibraryRequest = z
  .object({
    name: z.string().min(1).max(100),
    kind: z.enum(LIBRARY_KINDS),
    flavour: z.string().trim().min(1).max(40).nullable().optional(),
    path: z.string().min(1),
  })
  .openapi('CreateLibraryRequest');

const UpdateLibraryRequest = UpdateLibraryRequestSchema.openapi('UpdateLibraryRequest');

const listLibrariesRoute = createRoute({
  method: 'get',
  path: '/api/libraries',
  tags: ['Library'],
  summary: 'List libraries',
  responses: {
    200: {
      description: 'Every library on this server',
      content: { 'application/json': { schema: z.array(Library) } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const createLibraryRoute = createRoute({
  method: 'post',
  path: '/api/libraries',
  tags: ['Library'],
  summary: 'Add a library root',
  request: { body: { content: { 'application/json': { schema: CreateLibraryRequest } } } },
  responses: {
    201: {
      description: 'The library was added',
      content: { 'application/json': { schema: Library } },
    },
    400: {
      description: 'The path is not a readable directory',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not an administrator',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const updateLibraryRoute = createRoute({
  method: 'patch',
  path: '/api/libraries/{id}',
  tags: ['Library'],
  summary: "Change a library's settings",
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: UpdateLibraryRequest } } },
  },
  responses: {
    200: {
      description: 'The library was updated',
      content: { 'application/json': { schema: Library } },
    },
    400: {
      description: 'The connected app chosen cannot fulfil requests for this library',
      content: { 'application/json': { schema: RefusalSchema } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not an administrator',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const listFacetsRoute = createRoute({
  method: 'get',
  path: '/api/library-facets',
  tags: ['Library'],
  summary: 'List what there is to filter by',
  responses: {
    200: {
      description: 'The genres and decades in use, and the best rating held',
      content: { 'application/json': { schema: LibraryFacets } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const ItemsQuery = z.object({
  search: z.string().optional(),
  kind: z.enum(['films', 'shows']).optional(),
  genre: z.string().optional(),
  genres: z.string().optional(),
  decades: z.string().optional(),
  occasions: z.string().optional(),
  audioLanguages: z.string().optional(),
  audioCodecs: z.string().optional(),
  audioChannels: z.string().optional(),
  yearFrom: z.coerce.number().int().optional(),
  yearTo: z.coerce.number().int().optional(),
  minRating: z.coerce.number().min(0).max(10).optional(),
  ids: z.string().optional(),
  order: z.enum(['title', 'newest', 'rated', 'yourRating']).optional(),
  minYourStars: z.coerce.number().int().min(1).max(5).optional(),
  versions: z.enum(['all']).optional(),
  details: z.enum(['full']).optional().openapi({
    description:
      "full: each item also carries its overview, tagline and the server's region's certification, for a client that shows them in a list and cannot ask for each title as it is chosen",
  }),
  shows: z.enum(['once']).optional().openapi({
    description:
      'once: each programme stands once, as whichever of its episodes comes first in the order asked for, so a page counts programmes and films rather than files',
  }),
  limit: z.coerce.number().int().positive().max(200).optional(),
  offset: z.coerce.number().int().nonnegative().optional(),
});

const listItemsRoute = createRoute({
  method: 'get',
  path: '/api/libraries/{id}/items',
  tags: ['Library'],
  summary: 'List the items in a library',
  request: {
    params: z.object({ id: z.string().uuid() }),
    query: ItemsQuery,
  },
  responses: {
    200: {
      description: 'A page of items',
      content: {
        'application/json': {
          schema: z.object({ items: z.array(MediaSummary), total: z.number().int() }),
        },
      },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const homeShelvesRoute = createRoute({
  method: 'get',
  path: '/api/home-shelves',
  tags: ['Library'],
  summary: 'Read the next shelves of the front page',
  description:
    'The endless part of the front page, a page of shelves at a time: a shelf for each genre, then each decade, then each genre from other angles, then the same shelves come round again. A title is shown on one shelf only. Send the cursor from one page to read the next.',
  request: {
    query: z.object({
      libraryIds: z.string(),
      leaning: z.string().optional().openapi({
        description: 'The genres the viewer leans towards, most first, separated by commas',
      }),
      cursor: z.string().max(64).optional(),
      count: z.coerce.number().int().min(1).max(30).default(10),
    }),
  },
  responses: {
    200: {
      description: 'A page of shelves, and the cursor for the next',
      content: { 'application/json': { schema: HomeShelvesSchema } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const listItemsAcrossRoute = createRoute({
  method: 'get',
  path: '/api/library-items',
  tags: ['Library'],
  summary: 'List the items of several libraries at once',
  request: {
    query: ItemsQuery.extend({
      libraryIds: z.string(),
      counted: z.enum(['no']).optional(),
      home: z.enum(['yes']).optional().openapi({
        description:
          'yes: the items are for the home page, so none from a library or with a genre the profile watching keeps off it',
      }),
    }),
  },
  responses: {
    200: {
      description: 'A page of items',
      content: {
        'application/json': {
          schema: z.object({ items: z.array(MediaSummary), total: z.number().int() }),
        },
      },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const getMediaRoute = createRoute({
  method: 'get',
  path: '/api/media/{id}',
  tags: ['Library'],
  summary: 'Read one item in full',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'The item, including its streams',
      content: { 'application/json': { schema: MediaDetail } },
    },
    404: {
      description: 'No such item',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const ScanAccepted = z.object({ jobId: z.string(), state: z.string() }).openapi('ScanAccepted');

const ScanState = z
  .object({
    jobId: z.string(),
    state: z.string(),
    phase: MessageSchema.nullable(),
    processed: z.number().int().nonnegative().nullable(),
    total: z.number().int().nonnegative().nullable(),
    item: z.string().nullable().default(null),
  })
  .openapi('ScanState');

const readLibraryFilesAgainRoute = createRoute({
  method: 'post',
  path: '/api/libraries/{id}/read-again',
  tags: ['Library'],
  summary: 'Queue the files given, and the folders they are in, to be read again',
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      content: {
        'application/json': {
          schema: z.object({ paths: z.array(z.string().min(1).max(4096)).min(1).max(5000) }),
        },
      },
    },
  },
  responses: {
    202: {
      description: 'The files were queued to be read again, or none of them is in the library',
      content: { 'application/json': { schema: z.object({ jobId: z.string().nullable() }) } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not an administrator',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const scanLibraryRoute = createRoute({
  method: 'post',
  path: '/api/libraries/{id}/scan',
  tags: ['Library'],
  summary: 'Queue a scan for new, changed and removed files',
  request: {
    params: z.object({ id: z.string().uuid() }),
    query: z.object({
      force: z.enum(['true', 'false']).optional(),
      runId: z.string().min(1).max(64).optional(),
      runOf: z.coerce.number().int().positive().max(100).optional(),
    }),
  },
  responses: {
    202: {
      description: 'The scan was queued',
      content: { 'application/json': { schema: ScanAccepted } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not an administrator',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const CorrectionRequest = z
  .object({
    reference: z.string().min(1),
    kind: z.enum(['tv', 'movie']).optional(),
    keep: z.array(TitleFieldSchema).optional(),
  })
  .openapi('CorrectionRequest');

const Correction = z
  .object({
    corrected: z.number().int().nonnegative(),
    jobId: z.string().nullable(),
  })
  .openapi('Correction');

const correctMatchRoute = createRoute({
  method: 'post',
  path: '/api/media/{id}/match',
  tags: ['Library'],
  summary: 'Correct which catalogue entry a file is, and read it again',
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: CorrectionRequest } } },
  },
  responses: {
    200: {
      description: 'How many files the correction reached',
      content: { 'application/json': { schema: Correction } },
    },
    400: {
      description: 'Nothing in what was pasted looked like a catalogue id',
      content: { 'application/json': { schema: NotFound } },
    },
    404: {
      description: 'No such item',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const ArtworkPartQuerySchema = z.object({
  season: z.coerce.number().int().min(0).max(9999).optional(),
  episode: z.coerce.number().int().min(1).max(99_999).optional(),
});

const artworkChoicesRoute = createRoute({
  method: 'get',
  path: '/api/media/{id}/artwork',
  tags: ['Library'],
  summary: 'List the posters, backdrops and logos the catalogue has for an item’s title',
  request: { params: z.object({ id: z.string().uuid() }), query: ArtworkPartQuerySchema },
  responses: {
    200: {
      description: 'What there is to choose from, and what is chosen now',
      content: { 'application/json': { schema: ArtworkChoicesSchema.openapi('ArtworkChoices') } },
    },
    404: {
      description: 'No such item, or it is not matched to the catalogue',
      content: { 'application/json': { schema: NotFound } },
    },
    503: {
      description: 'The catalogue could not be asked',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const ArtworkChosen = z.object({ jobId: z.string().nullable() }).openapi('ArtworkChosen');

const chooseArtworkRoute = createRoute({
  method: 'put',
  path: '/api/media/{id}/artwork/{kind}',
  tags: ['Library'],
  summary: 'Choose one of the catalogue’s pictures for an item’s title, for every file of it',
  request: {
    params: z.object({ id: z.string().uuid(), kind: ArtworkKindSchema }),
    query: ArtworkPartQuerySchema,
    body: {
      content: { 'application/json': { schema: ChooseArtworkSchema.openapi('ChooseArtwork') } },
    },
  },
  responses: {
    200: {
      description: 'The picture is chosen',
      content: { 'application/json': { schema: ArtworkChosen } },
    },
    400: {
      description: 'That picture is not one the catalogue offers for this title',
      content: { 'application/json': { schema: NotFound } },
    },
    404: {
      description: 'No such item, or it is not matched to the catalogue',
      content: { 'application/json': { schema: NotFound } },
    },
    503: {
      description: 'The catalogue could not be asked',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const forgetArtworkRoute = createRoute({
  method: 'delete',
  path: '/api/media/{id}/artwork/{kind}',
  tags: ['Library'],
  summary: 'Go back to the catalogue’s own picture for an item’s title',
  request: {
    params: z.object({ id: z.string().uuid(), kind: ArtworkKindSchema }),
    query: ArtworkPartQuerySchema,
  },
  responses: {
    200: {
      description: 'The choice is gone, with the job putting the catalogue’s pick back',
      content: { 'application/json': { schema: ArtworkChosen } },
    },
    404: {
      description: 'No such item, or it is not matched to the catalogue',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const RebuiltArtefacts = z
  .object({ preview: z.boolean(), trickplay: z.boolean() })
  .openapi('RebuiltArtefacts');

const rebuildArtefactsRoute = createRoute({
  method: 'post',
  path: '/api/media/{id}/artefacts/rebuild',
  tags: ['Library'],
  summary: 'Throw away one item’s preview and thumbnails so they are made again',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'What was there to throw away',
      content: { 'application/json': { schema: RebuiltArtefacts } },
    },
    404: {
      description: 'No such item',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const deleteMediaRoute = createRoute({
  method: 'delete',
  path: '/api/media/{id}',
  tags: ['Library'],
  summary: 'Delete one file from its library’s disk, with what was kept beside it, and forget it',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    204: { description: 'The file is gone, and Valence has forgotten it' },
    403: {
      description: 'The disk would not let Valence delete it',
      content: { 'application/json': { schema: Forbidden } },
    },
    404: {
      description: 'No such item',
      content: { 'application/json': { schema: NotFound } },
    },
    500: {
      description: 'The file could not be deleted',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const MoveMediaRequest = z
  .object({ mediaIds: z.array(z.string().uuid()).min(1), libraryId: z.string().uuid() })
  .openapi('MoveMediaRequest');

const MovedMedia = z
  .object({ files: z.number().int().nonnegative(), jobId: z.string().nullable() })
  .openapi('MovedMedia');

const moveMediaRoute = createRoute({
  method: 'post',
  path: '/api/media/move',
  tags: ['Library'],
  summary: 'Move files into another library, on its disk and in Valence, and read them again there',
  request: { body: { content: { 'application/json': { schema: MoveMediaRequest } } } },
  responses: {
    200: {
      description: 'How many files moved, and the job reading them again in their new library',
      content: { 'application/json': { schema: MovedMedia } },
    },
    400: {
      description: 'Only films and shows move, and only into a library of films or shows',
      content: { 'application/json': { schema: RefusalSchema } },
    },
    403: {
      description: 'The disk would not let Valence move them',
      content: { 'application/json': { schema: Forbidden } },
    },
    404: {
      description: 'No such items, or no such library',
      content: { 'application/json': { schema: NotFound } },
    },
    409: {
      description: 'They are in that library already, or a file of that name is there',
      content: { 'application/json': { schema: RefusalSchema } },
    },
    500: {
      description: 'A file could not be moved',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const DeletedSeries = z.object({ files: z.number().int().nonnegative() }).openapi('DeletedSeries');

const deleteSeriesRoute = createRoute({
  method: 'delete',
  path: '/api/series/{seriesId}',
  tags: ['Library'],
  summary: 'Delete every episode of a series from its library’s disk, and forget the series',
  request: { params: z.object({ seriesId: z.string().uuid() }) },
  responses: {
    200: {
      description: 'How many files went',
      content: { 'application/json': { schema: DeletedSeries } },
    },
    403: {
      description: 'The disk would not let Valence delete them, after any it already had',
      content: { 'application/json': { schema: Forbidden } },
    },
    404: {
      description: 'No such series',
      content: { 'application/json': { schema: NotFound } },
    },
    500: {
      description: 'The files could not be deleted',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const forgetCorrectionRoute = createRoute({
  method: 'delete',
  path: '/api/media/{id}/match',
  tags: ['Library'],
  summary: 'Forget a correction and read the file as the catalogue finds it',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'How many files went back to the catalogue',
      content: { 'application/json': { schema: Correction } },
    },
    404: {
      description: 'No such item',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const PreviewMoment = PreviewMomentSchema.openapi('PreviewMoment');

const PreviewMomentRequest = z
  .object({
    atSeconds: z.number().int().nonnegative(),
    durationSeconds: z.number().int().positive().nullish(),
  })
  .openapi('PreviewMomentRequest');

const PreviewMomentCleared = z.object({ cleared: z.boolean() }).openapi('PreviewMomentCleared');

const setPreviewMomentRoute = createRoute({
  method: 'put',
  path: '/api/media/{id}/preview-moment',
  tags: ['Library'],
  summary: 'Choose where an item’s hover preview is cut from, and cut it again',
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: PreviewMomentRequest } } },
  },
  responses: {
    200: {
      description: 'The moment now in force',
      content: { 'application/json': { schema: PreviewMoment } },
    },
    400: {
      description: 'The moment lies past the end of the file',
      content: { 'application/json': { schema: NotFound } },
    },
    404: {
      description: 'No such item',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const clearPreviewMomentRoute = createRoute({
  method: 'delete',
  path: '/api/media/{id}/preview-moment',
  tags: ['Library'],
  summary: 'Go back to the automatic preview moment, and cut the clip again',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Whether there was a chosen moment to forget',
      content: { 'application/json': { schema: PreviewMomentCleared } },
    },
    404: {
      description: 'No such item',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const runningScansRoute = createRoute({
  method: 'get',
  path: '/api/libraries/scans',
  tags: ['Library'],
  summary: 'List the scans running right now',
  responses: {
    200: {
      description: 'What the server is working on',
      content: {
        'application/json': {
          schema: z
            .object({
              scans: z.array(
                z.object({
                  jobId: z.string(),
                  kind: z.string(),
                  libraryId: z.string().nullable(),
                  phase: MessageSchema.nullable(),
                  processed: z.number().nullable(),
                  total: z.number().nullable(),
                  item: z.string().nullable().default(null),
                }),
              ),
            })
            .openapi('RunningScans'),
        },
      },
    },
    403: {
      description: 'That is for administrators',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const scanStateRoute = createRoute({
  method: 'get',
  path: '/api/libraries/scans/{jobId}',
  tags: ['Library'],
  summary: 'Report how a queued scan is getting on',
  request: { params: z.object({ jobId: z.string().min(1) }) },
  responses: {
    200: {
      description: 'The state of the scan',
      content: { 'application/json': { schema: ScanState } },
    },
    403: {
      description: 'That is for administrators',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const listShowsRoute = createRoute({
  method: 'get',
  path: '/api/libraries/{id}/shows',
  tags: ['Library'],
  summary: 'List the series in a library',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'The series, most recent arrival first',
      content: { 'application/json': { schema: ShowListSchema } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const getShowRoute = createRoute({
  method: 'get',
  path: '/api/libraries/{id}/shows/{showId}',
  tags: ['Library'],
  summary: 'Read one series and its episodes',
  request: {
    params: z.object({ id: z.string().uuid(), showId: z.string().min(1) }),
  },
  responses: {
    200: {
      description: 'The series, season by season',
      content: { 'application/json': { schema: ShowDetailSchema } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
    404: {
      description: 'No such library or series',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const comingUpRoute = createRoute({
  method: 'get',
  path: '/api/coming-up',
  tags: ['Library'],
  summary:
    'Read the programmes the viewer can watch that have an episode still to air, soonest first',
  responses: {
    200: {
      description: 'Each programme, with the next episode to air',
      content: { 'application/json': { schema: ComingUpSchema } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const upNextRoute = createRoute({
  method: 'get',
  path: '/api/up-next',
  tags: ['Library'],
  summary:
    'Read the episode that comes next in each programme the viewer is part way through, most recently watched first',
  responses: {
    200: {
      description: 'Each episode, with when the one before it was last watched',
      content: { 'application/json': { schema: UpNextSchema } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: RefusalSchema } },
    },
  },
});

const resetLibraryRoute = createRoute({
  method: 'post',
  path: '/api/libraries/{id}/reset',
  tags: ['Library'],
  summary: 'Delete every item in a library and queue a scan to repopulate it from nothing',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    202: {
      description: 'The library was cleared and a scan was queued',
      content: { 'application/json': { schema: ScanAccepted } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not an administrator',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const deleteLibraryRoute = createRoute({
  method: 'delete',
  path: '/api/libraries/{id}',
  tags: ['Library'],
  summary: 'Delete a library and everything known about it, stopping any work running for it',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    204: { description: 'The library was deleted; the files it read are untouched' },
    403: {
      description: 'Not an administrator',
      content: { 'application/json': { schema: Forbidden } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
  },
});

const regeneratePreviewsRoute = createRoute({
  method: 'post',
  path: '/api/libraries/{id}/regenerate-previews',
  tags: ['Library'],
  summary: "Queue preview regeneration for a library's current forced audio language",
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    202: {
      description: 'Preview regeneration was queued',
      content: { 'application/json': { schema: ScanAccepted } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not an administrator',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const LeftOut = LeftOutSchema.openapi('LeftOut');

const LeftOutChange = LeftOutChangeSchema.openapi('LeftOutChange');

const listLeftOutRoute = createRoute({
  method: 'get',
  path: '/api/libraries/{id}/left-out',
  tags: ['Library'],
  summary: 'List the files and folders left out of a library’s scans',
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'What is left out, by path',
      content: { 'application/json': { schema: z.array(LeftOut) } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not allowed to change libraries',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const leaveOutRoute = createRoute({
  method: 'post',
  path: '/api/libraries/{id}/left-out',
  tags: ['Library'],
  summary: 'Leave a file or folder out of a library, and scan it so what was there goes',
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      content: { 'application/json': { schema: LeaveOutRequestSchema.openapi('LeaveOutRequest') } },
    },
  },
  responses: {
    201: {
      description: 'It is left out, and a scan is taking it away',
      content: { 'application/json': { schema: LeftOutChange } },
    },
    400: {
      description: 'The path is not inside the library',
      content: { 'application/json': { schema: NotFound } },
    },
    404: {
      description: 'No such library',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not allowed to change libraries',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

const bringBackRoute = createRoute({
  method: 'delete',
  path: '/api/libraries/{id}/left-out/{leftOutId}',
  tags: ['Library'],
  summary: 'Bring a file or folder back into a library’s scans, and scan it so it returns',
  request: { params: z.object({ id: z.string().uuid(), leftOutId: z.string().min(1) }) },
  responses: {
    200: {
      description: 'It is back, and a scan is reading it',
      content: { 'application/json': { schema: LeftOutChange } },
    },
    404: {
      description: 'Nothing like that is left out of this library',
      content: { 'application/json': { schema: NotFound } },
    },
    403: {
      description: 'Not allowed to change libraries',
      content: { 'application/json': { schema: Forbidden } },
    },
  },
});

export { ScanAccepted };

export {
  ItemsQuery,
  homeShelvesRoute,
  listLibrariesRoute,
  createLibraryRoute,
  updateLibraryRoute,
  listItemsAcrossRoute,
  listItemsRoute,
  listFacetsRoute,
  getMediaRoute,
  readLibraryFilesAgainRoute,
  scanLibraryRoute,
  scanStateRoute,
  resetLibraryRoute,
  deleteLibraryRoute,
  listShowsRoute,
  getShowRoute,
  comingUpRoute,
  upNextRoute,
  runningScansRoute,
  correctMatchRoute,
  forgetCorrectionRoute,
  listLeftOutRoute,
  leaveOutRoute,
  bringBackRoute,
  rebuildArtefactsRoute,
  deleteMediaRoute,
  moveMediaRoute,
  deleteSeriesRoute,
  setPreviewMomentRoute,
  clearPreviewMomentRoute,
  regeneratePreviewsRoute,
  artworkChoicesRoute,
  chooseArtworkRoute,
  forgetArtworkRoute,
};
