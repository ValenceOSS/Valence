import { CountryCodeSchema } from "@ValenceContracts/schemas/MusicPreferences";
import { MusicReleasesSchema } from "@ValenceContracts/schemas/MusicReleases";
import { BookAboutSchema } from "@ValenceContracts/schemas/BookAbout";
import { createRoute, z } from "@hono/zod-openapi";
import { SOURCE_TROUBLE_RESPONSE } from "@ValenceServer/routes/SOURCE_TROUBLE_RESPONSE";
import { AnimeAnswerSchema } from "@ValenceContracts/schemas/Anime";
import {
  CatalogueListingSchema,
  TitleFilesQuerySchema,
  TitleFilesSchema,
} from "@ValenceContracts/schemas/AdminCatalogue";
import { RefusalSchema } from "@ValenceContracts/schemas/Refusal";
import { RequestNowSchema } from "@ValenceContracts/schemas/RequestNow";
import { MissingAlbumsSchema } from "@ValenceContracts/schemas/MissingAlbums";
import {
  RequestsAvailabilitySchema,
  RequestsOverviewSchema,
} from "@ValenceContracts/schemas/Requests";
import {
  IndexerCatalogueSchema,
  IndexerDefinitionDetailSchema,
} from "@ValenceContracts/schemas/IndexerDefinition";
import {
  IndexerChangeSchema,
  IndexerDraftSchema,
  IndexerSchema,
  IndexerTestSchema,
  ReleaseSearchOutcomeSchema,
  ReleaseSearchSchema,
} from "@ValenceContracts/schemas/Indexer";
import {
  DownloadClientChangeSchema,
  DownloadClientDraftSchema,
  DownloadClientSchema,
  DownloadClientTestSchema,
} from "@ValenceContracts/schemas/DownloadClient";
import { GiveUpRulesSchema } from "@ValenceContracts/schemas/GiveUpRules";
import {
  MusicSourcesAnswerSchema,
  MusicSourcesSchema,
} from "@ValenceContracts/schemas/MusicSources";
import {
  ArrAppChangeSchema,
  ArrAppChoicesSchema,
  ArrAppDraftSchema,
  ArrAppSchema,
  ArrAppTestSchema,
  ArrQueueSchema,
  HandedToSchema,
  HandOffDownloadSchema,
  ProwlarrImportSchema,
} from "@ValenceContracts/schemas/ArrApp";
import {
  ProfilesOnOfferSchema,
  QualityProfileChangeSchema,
  ProfileOrderSchema,
  QualityProfileDraftSchema,
  QualityProfileSchema,
} from "@ValenceContracts/schemas/QualityProfile";
import {
  CatalogueSeasonSchema,
  MediaRequestAskSchema,
  MediaRequestKindSchema,
  MediaRequestChangeSchema,
  NarrationDecisionSchema,
  ProfileAskDecisionSchema,
  BlockedReleaseSchema,
  MediaRequestDecidedSchema,
  MediaRequestDecisionSchema,
  MediaRequestPickSchema,
  MediaRequestRefusalSchema,
  DownloadStopSchema,
  MediaRequestFollowSchema,
  MediaRequestSchema,
  MissingSearchSchema,
  MUSIC_CATALOGUE_KINDS,
  MusicCatalogueHitSchema,
  RequestLogEntrySchema,
} from "@ValenceContracts/schemas/MediaRequest";
import {
  CATALOGUE_SEARCH_KINDS,
  CATALOGUE_BROWSE_KINDS,
  CATALOGUE_LISTS,
  CatalogueDiscoverySchema,
  CatalogueGenreSchema,
  CataloguePageSchema,
  PersonWorkSchema,
  SimilarTitlesSchema,
  CatalogueTitleDetailSchema,
  CatalogueTitleSchema,
  RequestProgressSchema,
} from "@ValenceContracts/schemas/CatalogueTitle";
import {
  DownloadFilingSchema,
  DownloadQueueSchema,
  QueuedDownloadSchema,
  ReleaseSendSchema,
} from "@ValenceContracts/schemas/DownloadQueue";

const RequestsError = RefusalSchema.openapi("RequestsError");

const RequestsAvailabilityAnswer = RequestsAvailabilitySchema.openapi("RequestsAvailability");

const RequestsOverviewAnswer = RequestsOverviewSchema.openapi("RequestsOverview");

const requestsAvailabilityRoute = createRoute({
  method: "get",
  path: "/api/requests/availability",
  tags: ["Requests"],
  summary: "Say whether this server takes requests at all",
  responses: {
    200: {
      description: "Whether the requests service is set up",
      content: { "application/json": { schema: RequestsAvailabilityAnswer } },
    },
    401: {
      description: "Nobody is signed in",
      content: { "application/json": { schema: RequestsError } },
    },
  },
});

const adminRequestsOverviewRoute = createRoute({
  method: "get",
  path: "/api/admin/requests",
  tags: ["Admin"],
  summary: "Read what the server last heard from the requests service",
  responses: {
    200: {
      description: "Where the service is, whether it answered, and how its VPN is",
      content: { "application/json": { schema: RequestsOverviewAnswer } },
    },
    403: {
      description: "Not allowed to manage requesting",
      content: { "application/json": { schema: RequestsError } },
    },
    404: {
      description: "Requesting is off",
      content: { "application/json": { schema: RequestsError } },
    },
  },
});

const adminCatalogueRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/catalogue",
  tags: ["Admin"],
  summary:
    "List the Catalogue: every title the libraries hold and every title asked for, with where each stands",
  responses: {
    200: {
      description: "Every title, once",
      content: { "application/json": { schema: CatalogueListingSchema } },
    },
    403: {
      description: "Not allowed to manage requesting",
      content: { "application/json": { schema: RequestsError } },
    },
  },
});

const adminTitleFilesRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/catalogue/files",
  tags: ["Admin"],
  summary: "Read the files the libraries hold of one title, and the folder it is kept in",
  request: { query: TitleFilesQuerySchema },
  responses: {
    200: {
      description: "Its files",
      content: { "application/json": { schema: TitleFilesSchema } },
    },
    403: {
      description: "Not allowed to manage requesting",
      content: { "application/json": { schema: RequestsError } },
    },
  },
});

const adminCheckRequestsRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/check",
  tags: ["Admin"],
  summary: "Ask the requests service how it is, now",
  responses: {
    200: {
      description: "What it said",
      content: { "application/json": { schema: RequestsOverviewAnswer } },
    },
    403: {
      description: "Not allowed to manage requesting",
      content: { "application/json": { schema: RequestsError } },
    },
    404: {
      description: "Requesting is off",
      content: { "application/json": { schema: RequestsError } },
    },
  },
});

const IndexerAnswer = IndexerSchema.openapi("Indexer");

const DefinitionIdParameter = z.object({
  id: z
    .string()
    .min(1)
    .openapi({ param: { name: "id", in: "path" } }),
});

const IndexerTestAnswer = IndexerTestSchema.openapi("IndexerTest");

const IndexerIdParameter = z.object({
  id: z
    .string()
    .uuid()
    .openapi({ param: { name: "id", in: "path" } }),
});

/**
 * The failures every route onto the requests service can answer with, beside its own.
 *
 * @param extra - What else this route can answer.
 * @returns The responses.
 */
const failures = <Extra extends object>(extra: Extra) => ({
  ...extra,
  403: {
    description: "Not allowed to manage requesting",
    content: { "application/json": { schema: RequestsError } },
  },
  404: {
    description: "Requesting is off, or there is no such indexer",
    content: { "application/json": { schema: RequestsError } },
  },
  502: {
    description: "The requests service could not be heard",
    content: { "application/json": { schema: RequestsError } },
  },
});

const REFUSED_BODY = {
  400: {
    description: "That is not what this takes",
    content: { "application/json": { schema: RequestsError } },
  },
};

const listIndexersRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/indexers",
  tags: ["Admin"],
  summary: "List the indexers requesting searches",
  responses: failures({
    200: {
      description: "Every indexer, without its key",
      content: { "application/json": { schema: z.array(IndexerAnswer) } },
    },
  }),
});

const addIndexerRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/indexers",
  tags: ["Admin"],
  summary: "Add a Torznab or Newznab indexer",
  request: { body: { content: { "application/json": { schema: IndexerDraftSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    201: {
      description: "The indexer, as kept",
      content: { "application/json": { schema: IndexerAnswer } },
    },
  }),
});

const tryIndexerRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/indexers/try",
  tags: ["Admin"],
  summary: "Try an indexer before keeping it",
  request: { body: { content: { "application/json": { schema: IndexerDraftSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Whether it answered, and what it can search",
      content: { "application/json": { schema: IndexerTestAnswer } },
    },
  }),
});

const changeIndexerRoute = createRoute({
  method: "patch",
  path: "/api/admin/requests/indexers/{id}",
  tags: ["Admin"],
  summary: "Change an indexer",
  request: {
    params: IndexerIdParameter,
    body: { content: { "application/json": { schema: IndexerChangeSchema } } },
  },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The indexer, as changed",
      content: { "application/json": { schema: IndexerAnswer } },
    },
  }),
});

const removeIndexerRoute = createRoute({
  method: "delete",
  path: "/api/admin/requests/indexers/{id}",
  tags: ["Admin"],
  summary: "Remove an indexer",
  request: { params: IndexerIdParameter },
  responses: failures({ 204: { description: "Removed" } }),
});

const testIndexerRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/indexers/{id}/test",
  tags: ["Admin"],
  summary: "Test a kept indexer, reading what it can search again",
  request: { params: IndexerIdParameter },
  responses: failures({
    200: {
      description: "Whether it answered, and what it can search",
      content: { "application/json": { schema: IndexerTestAnswer } },
    },
  }),
});

const tryIndexerChangeRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/indexers/{id}/try",
  tags: ["Admin"],
  summary: "Try a change to a kept indexer before saving it, with the key it already has",
  request: {
    params: IndexerIdParameter,
    body: { content: { "application/json": { schema: IndexerDraftSchema } } },
  },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Whether it answered, and what it can search",
      content: { "application/json": { schema: IndexerTestAnswer } },
    },
  }),
});

const searchReleasesRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/search",
  tags: ["Admin"],
  summary: "Search every enabled indexer at once",
  request: { body: { content: { "application/json": { schema: ReleaseSearchSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "What every indexer found, and what each said",
      content: {
        "application/json": { schema: ReleaseSearchOutcomeSchema.openapi("ReleaseSearchOutcome") },
      },
    },
  }),
});

const listDefinitionsRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/definitions",
  tags: ["Admin"],
  summary: "List the sites Valence has definitions for",
  responses: failures({
    200: {
      description: "Every definition in the catalogue, and how the catalogue last fared",
      content: {
        "application/json": { schema: IndexerCatalogueSchema.openapi("IndexerCatalogue") },
      },
    },
  }),
});

const refreshDefinitionsRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/definitions/refresh",
  tags: ["Admin"],
  summary: "Fetch the definitions that changed since the catalogue was last brought up to date",
  responses: failures({
    200: {
      description: "The catalogue, brought up to date where it could be",
      content: { "application/json": { schema: IndexerCatalogueSchema } },
    },
  }),
});

const readDefinitionRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/definitions/{id}",
  tags: ["Admin"],
  summary: "Describe one definition, with the settings it asks for",
  request: { params: DefinitionIdParameter },
  responses: failures({
    200: {
      description: "The definition",
      content: {
        "application/json": {
          schema: IndexerDefinitionDetailSchema.openapi("IndexerDefinitionDetail"),
        },
      },
    },
  }),
});

const DownloadClientAnswer = DownloadClientSchema.openapi("DownloadClient");

const DownloadClientTestAnswer = DownloadClientTestSchema.openapi("DownloadClientTest");

const QueuedDownloadAnswer = QueuedDownloadSchema.openapi("QueuedDownload");

const RecordIdParameter = z.object({
  id: z
    .string()
    .uuid()
    .openapi({ param: { name: "id", in: "path" } }),
});

const listDownloadClientsRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/clients",
  tags: ["Admin"],
  summary: "List the download clients releases are sent to",
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Every download client, without its password or key",
      content: { "application/json": { schema: z.array(DownloadClientAnswer) } },
    },
  }),
});

const addDownloadClientRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/clients",
  tags: ["Admin"],
  summary: "Add a qBittorrent, Transmission, SABnzbd or NZBGet client",
  request: { body: { content: { "application/json": { schema: DownloadClientDraftSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    201: {
      description: "The client, as kept",
      content: { "application/json": { schema: DownloadClientAnswer } },
    },
  }),
});

const tryDownloadClientRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/clients/try",
  tags: ["Admin"],
  summary: "Try a download client before keeping it",
  request: { body: { content: { "application/json": { schema: DownloadClientDraftSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Whether it answered, and which version it is",
      content: { "application/json": { schema: DownloadClientTestAnswer } },
    },
  }),
});

const changeDownloadClientRoute = createRoute({
  method: "patch",
  path: "/api/admin/requests/clients/{id}",
  tags: ["Admin"],
  summary: "Change a download client",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: DownloadClientChangeSchema } } },
  },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The client, as changed",
      content: { "application/json": { schema: DownloadClientAnswer } },
    },
  }),
});

const removeDownloadClientRoute = createRoute({
  method: "delete",
  path: "/api/admin/requests/clients/{id}",
  tags: ["Admin"],
  summary: "Remove a download client, and stop following what was sent to it",
  request: { params: RecordIdParameter },
  responses: failures({ ...REFUSED_BODY, 204: { description: "Removed" } }),
});

const testDownloadClientRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/clients/{id}/test",
  tags: ["Admin"],
  summary: "Test a kept download client",
  request: { params: RecordIdParameter },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Whether it answered, and which version it is",
      content: { "application/json": { schema: DownloadClientTestAnswer } },
    },
  }),
});

const tryDownloadClientChangeRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/clients/{id}/try",
  tags: ["Admin"],
  summary: "Try a change to a kept download client, with the password it already has",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: DownloadClientDraftSchema } } },
  },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Whether it answered, and which version it is",
      content: { "application/json": { schema: DownloadClientTestAnswer } },
    },
  }),
});

const ArrAppAnswer = ArrAppSchema.openapi("ConnectedApp");

const ArrAppTestAnswer = ArrAppTestSchema.openapi("ConnectedAppTest");

const listArrAppsRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/arr-apps",
  tags: ["Admin"],
  summary: "List the connected Radarr, Sonarr, Lidarr and Prowlarr apps",
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Every connected app, without its API key",
      content: { "application/json": { schema: z.array(ArrAppAnswer) } },
    },
  }),
});

const addArrAppRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/arr-apps",
  tags: ["Admin"],
  summary: "Connect a Radarr, Sonarr, Lidarr or Prowlarr",
  request: { body: { content: { "application/json": { schema: ArrAppDraftSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    201: {
      description: "The app, as kept",
      content: { "application/json": { schema: ArrAppAnswer } },
    },
  }),
});

const tryArrAppRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/arr-apps/try",
  tags: ["Admin"],
  summary: "Try a connected app before keeping it",
  request: { body: { content: { "application/json": { schema: ArrAppDraftSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Whether it answered, and which version it is",
      content: { "application/json": { schema: ArrAppTestAnswer } },
    },
  }),
});

const readArrQueueRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/arr-apps/queue",
  tags: ["Admin"],
  summary: "Read what each connected Radarr, Sonarr and Lidarr has in its queue",
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Each app, whether it answered, and its queue",
      content: { "application/json": { schema: ArrQueueSchema.openapi("ConnectedAppQueue") } },
    },
  }),
});

const changeArrAppRoute = createRoute({
  method: "patch",
  path: "/api/admin/requests/arr-apps/{id}",
  tags: ["Admin"],
  summary: "Change a connected app. A key left blank is kept as it is",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: ArrAppChangeSchema } } },
  },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The app, as changed",
      content: { "application/json": { schema: ArrAppAnswer } },
    },
  }),
});

const removeArrAppRoute = createRoute({
  method: "delete",
  path: "/api/admin/requests/arr-apps/{id}",
  tags: ["Admin"],
  summary: "Disconnect an app, and remove the indexers a Prowlarr brought in",
  request: { params: RecordIdParameter },
  responses: failures({ ...REFUSED_BODY, 204: { description: "Disconnected" } }),
});

const testArrAppRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/arr-apps/{id}/test",
  tags: ["Admin"],
  summary: "Test a connected app, and remember how it went",
  request: { params: RecordIdParameter },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Whether it answered, and which version it is",
      content: { "application/json": { schema: ArrAppTestAnswer } },
    },
  }),
});

const tryArrAppChangeRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/arr-apps/{id}/try",
  tags: ["Admin"],
  summary: "Try a change to a connected app, with the key it already has",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: ArrAppDraftSchema } } },
  },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Whether it answered, and which version it is",
      content: { "application/json": { schema: ArrAppTestAnswer } },
    },
  }),
});

const readArrAppChoicesRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/arr-apps/{id}/choices",
  tags: ["Admin"],
  summary: "Read the root folders and profiles a library handed to an app may choose from",
  request: { params: RecordIdParameter },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Its root folders, quality profiles and, for Lidarr, metadata profiles",
      content: {
        "application/json": { schema: ArrAppChoicesSchema.openapi("ConnectedAppChoices") },
      },
    },
  }),
});

const importArrIndexersRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/arr-apps/{id}/import-indexers",
  tags: ["Admin"],
  summary: "Bring a Prowlarr’s indexers in now, as they are brought in every hour",
  request: { params: RecordIdParameter },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "How many were added, changed, removed and left as they were",
      content: { "application/json": { schema: ProwlarrImportSchema.openapi("ProwlarrImport") } },
    },
  }),
});

const GiveUpRulesAnswer = GiveUpRulesSchema.openapi("GiveUpRules");

const readGiveUpRulesRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/give-up-rules",
  tags: ["Admin"],
  summary: "Read when a download is given up on and the next best release tried",
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The rules. A wait that is null never gives up",
      content: { "application/json": { schema: GiveUpRulesAnswer } },
    },
  }),
});

const changeGiveUpRulesRoute = createRoute({
  method: "put",
  path: "/api/admin/requests/give-up-rules",
  tags: ["Admin"],
  summary: "Change when a download is given up on and the next best release tried",
  request: { body: { content: { "application/json": { schema: GiveUpRulesSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The rules, as kept",
      content: { "application/json": { schema: GiveUpRulesAnswer } },
    },
  }),
});

const MusicSourcesAnswer = MusicSourcesAnswerSchema.openapi("MusicSources");

const readMusicSourcesRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/music-sources",
  tags: ["Admin"],
  summary: "Read the order kinds of source are searched in for a song, and for an album",
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description:
        "The orders, and the kinds of source the requests service has now. An album order that is null searches every kind at once and takes the best",
      content: { "application/json": { schema: MusicSourcesAnswer } },
    },
  }),
});

const changeMusicSourcesRoute = createRoute({
  method: "put",
  path: "/api/admin/requests/music-sources",
  tags: ["Admin"],
  summary: "Change the order kinds of source are searched in for a song, and for an album",
  request: { body: { content: { "application/json": { schema: MusicSourcesSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The orders as kept, and the kinds of source the requests service has now",
      content: { "application/json": { schema: MusicSourcesAnswer } },
    },
  }),
});

const readDownloadQueueRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/downloads",
  tags: ["Admin"],
  summary: "Read every download Valence has sent, and how each client is",
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The queue",
      content: {
        "application/json": { schema: DownloadQueueSchema.openapi("DownloadQueue") },
      },
    },
  }),
});

const sendReleaseRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/downloads",
  tags: ["Admin"],
  summary: "Send a release to a download client",
  request: { body: { content: { "application/json": { schema: ReleaseSendSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    201: {
      description: "The download, as sent",
      content: { "application/json": { schema: QueuedDownloadAnswer } },
    },
  }),
});

const pauseQueuedDownloadRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/downloads/{id}/pause",
  tags: ["Admin"],
  summary: "Pause a download in its client",
  request: { params: RecordIdParameter },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The download, as its client now has it",
      content: { "application/json": { schema: QueuedDownloadAnswer } },
    },
  }),
});

const resumeQueuedDownloadRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/downloads/{id}/resume",
  tags: ["Admin"],
  summary: "Resume a download in its client",
  request: { params: RecordIdParameter },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The download, as its client now has it",
      content: { "application/json": { schema: QueuedDownloadAnswer } },
    },
  }),
});

const fileQueuedDownloadRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/downloads/{id}/file",
  tags: ["Admin"],
  summary: "File a download into a library, now or once it has finished",
  description:
    "Puts the download first in line to be imported and answers at once; the import itself follows, so its `filing` says `waiting` and then `importing` until it is done. A download a request fetched goes where the request says, so `libraryId` is left out; one sent by hand needs it.",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: DownloadFilingSchema } } },
  },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The download, as it now is, lined up to be imported",
      content: { "application/json": { schema: QueuedDownloadAnswer } },
    },
  }),
});

const removeQueuedDownloadRoute = createRoute({
  method: "delete",
  path: "/api/admin/requests/downloads/{id}",
  tags: ["Admin"],
  summary: "Remove a download from its client, deleting what it downloaded where asked",
  request: {
    params: RecordIdParameter,
    query: z.object({
      deleteData: z
        .enum(["true", "false"])
        .default("false")
        .openapi({ param: { name: "deleteData", in: "query" } }),
    }),
  },
  responses: failures({ ...REFUSED_BODY, 204: { description: "Removed" } }),
});

const QualityProfileAnswer = QualityProfileSchema.openapi("QualityProfile");

const listQualityProfilesRoute = createRoute({
  method: "get",
  path: "/api/admin/requests/profiles",
  tags: ["Admin"],
  summary: "List the quality profiles searches are judged against",
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Every profile",
      content: { "application/json": { schema: z.array(QualityProfileAnswer) } },
    },
  }),
});

const addQualityProfileRoute = createRoute({
  method: "post",
  path: "/api/admin/requests/profiles",
  tags: ["Admin"],
  summary: "Add a quality profile",
  request: { body: { content: { "application/json": { schema: QualityProfileDraftSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    201: {
      description: "The profile, as kept",
      content: { "application/json": { schema: QualityProfileAnswer } },
    },
  }),
});

const changeQualityProfileRoute = createRoute({
  method: "patch",
  path: "/api/admin/requests/profiles/{id}",
  tags: ["Admin"],
  summary: "Change a quality profile",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: QualityProfileChangeSchema } } },
  },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "The profile, as changed",
      content: { "application/json": { schema: QualityProfileAnswer } },
    },
  }),
});

const reorderQualityProfilesRoute = createRoute({
  method: "put",
  path: "/api/admin/requests/profiles/order",
  tags: ["Admin"],
  summary: "Put the quality profiles in order, highest first",
  request: { body: { content: { "application/json": { schema: ProfileOrderSchema } } } },
  responses: failures({
    ...REFUSED_BODY,
    200: {
      description: "Every profile, in its new order",
      content: { "application/json": { schema: z.array(QualityProfileAnswer) } },
    },
  }),
});

const removeQualityProfileRoute = createRoute({
  method: "delete",
  path: "/api/admin/requests/profiles/{id}",
  tags: ["Admin"],
  summary: "Remove a quality profile",
  request: { params: RecordIdParameter },
  responses: failures({ ...REFUSED_BODY, 204: { description: "Removed" } }),
});

const MediaRequestAnswer = MediaRequestSchema.openapi("MediaRequest");

/**
 * The failures every route onto somebody's requests can answer with, beside its own.
 *
 * @param extra - What else this route can answer.
 * @returns The responses.
 */
const requestFailures = <Extra extends object>(extra: Extra) => ({
  ...REFUSED_BODY,
  ...extra,
  403: {
    description: "Not allowed to do this with requests",
    content: { "application/json": { schema: RequestsError } },
  },
  404: {
    description: "Requesting is off, or there is no such request",
    content: { "application/json": { schema: RequestsError } },
  },
  502: {
    description: "The requests service could not be heard",
    content: { "application/json": { schema: RequestsError } },
  },
});

const ONE_REQUEST = {
  200: {
    description: "The request, as it now is",
    content: { "application/json": { schema: MediaRequestAnswer } },
  },
};

const listMediaRequestsRoute = createRoute({
  method: "get",
  path: "/api/requests/media",
  tags: ["Requests"],
  summary:
    "List requests for films and series: everybody’s to those who approve, otherwise one’s own",
  request: {
    query: z.object({
      songs: z
        .enum(["true", "false"])
        .optional()
        .openapi({
          param: { name: "songs", in: "query" },
          description:
            "Whether to list requests for single songs too, which apps older than them cannot read",
        }),
    }),
  },
  responses: requestFailures({
    200: {
      description: "The requests, newest first",
      content: { "application/json": { schema: z.array(MediaRequestAnswer) } },
    },
  }),
});

const profilesOnOfferRoute = createRoute({
  method: "get",
  path: "/api/requests/profiles",
  tags: ["Requests"],
  summary: "List the quality profiles somebody may ask with, for what they are asking for",
  request: {
    query: z.object({
      kind: MediaRequestKindSchema.openapi({ param: { name: "kind", in: "query" } }),
      libraryId: z
        .string()
        .min(1)
        .optional()
        .openapi({ param: { name: "libraryId", in: "query" } }),
      tmdbId: z.coerce
        .number()
        .int()
        .positive()
        .optional()
        .openapi({ param: { name: "tmdbId", in: "query" } }),
    }),
  },
  responses: requestFailures({
    200: {
      description: "What to offer, and whichever profile overrides the offer",
      content: {
        "application/json": { schema: ProfilesOnOfferSchema.openapi("ProfilesOnOffer") },
      },
    },
  }),
});

const askForMediaRoute = createRoute({
  method: "post",
  path: "/api/requests/media",
  tags: ["Requests"],
  summary: "Ask for a film, or for a series or some of its seasons",
  request: { body: { content: { "application/json": { schema: MediaRequestAskSchema } } } },
  responses: requestFailures({
    200: {
      description: "It had been asked for already; this was added to that request",
      content: { "application/json": { schema: MediaRequestAnswer } },
    },
    201: {
      description: "The request, as made",
      content: { "application/json": { schema: MediaRequestAnswer } },
    },
  }),
});

const seriesSeasonsRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/series/{tmdbId}/seasons",
  tags: ["Requests"],
  summary: "List the seasons a series has, to choose which to ask for",
  request: {
    params: z.object({
      tmdbId: z.coerce
        .number()
        .int()
        .positive()
        .openapi({ param: { name: "tmdbId", in: "path" } }),
    }),
  },
  responses: requestFailures({
    200: {
      description: "Its seasons, specials first, with how many episodes each holds",
      content: { "application/json": { schema: z.array(CatalogueSeasonSchema) } },
    },
  }),
});

const discoverRoute = createRoute({
  method: "get",
  path: "/api/requests/discover",
  tags: ["Requests"],
  summary: "List shelves of things to ask for, each saying where it stands",
  responses: requestFailures({
    200: {
      description: "Trending, popular and coming films and series, popular music, and the studios",
      content: { "application/json": { schema: CatalogueDiscoverySchema } },
    },
  }),
});

const catalogueBrowseRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/browse",
  tags: ["Requests"],
  summary: "List a page of films or series to ask for, whole rather than a shelf of them",
  request: {
    query: z.object({
      kind: z.enum(CATALOGUE_BROWSE_KINDS),
      list: z.enum(CATALOGUE_LISTS),
      studio: z.string().max(32).optional(),
      genre: z
        .string()
        .regex(/^\d{1,8}$/)
        .optional(),
      yearFrom: z.coerce.number().int().min(1870).max(2200).optional(),
      yearTo: z.coerce.number().int().min(1870).max(2200).optional(),
      minRating: z.coerce.number().min(0).max(10).optional(),
      page: z.coerce.number().int().positive().max(500).default(1),
    }),
  },
  responses: requestFailures({
    200: {
      description: "The page, each title saying where it stands, and whether there is more",
      content: { "application/json": { schema: CataloguePageSchema } },
    },
  }),
});

const musicChartRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/music-chart",
  tags: ["Requests"],
  summary: "List the albums or artists most listened to now, of every genre or of one",
  description: "In the country asked for, as two letters, or else in the country the server is in.",
  request: {
    query: z.object({
      kind: z.enum(["album", "artist"]),
      genre: z.coerce.number().int().min(0).max(100_000).default(0),
      country: CountryCodeSchema.optional(),
    }),
  },
  responses: requestFailures({
    200: {
      description: "The whole chart, up to a hundred, each title saying where it stands",
      content: { "application/json": { schema: CataloguePageSchema } },
    },
  }),
});

const musicReleasesRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/music-releases",
  tags: ["Requests"],
  summary: "List the records the artists in the library have just put out or have on the way",
  responses: requestFailures({
    200: {
      description:
        "The records, those to come first, each saying where it stands and when it is out",
      content: { "application/json": { schema: MusicReleasesSchema } },
    },
  }),
});

const personWorkRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/person/{personId}",
  tags: ["Requests"],
  summary:
    "List the films and series the catalogue credits somebody with, each saying where it stands",
  request: {
    params: z.object({
      personId: z.coerce.number().int().positive(),
    }),
  },
  responses: requestFailures({
    200: {
      description: "Their work, most popular first",
      content: { "application/json": { schema: PersonWorkSchema } },
    },
  }),
});

const similarTitlesRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/similar/{kind}/{id}",
  tags: ["Requests"],
  summary:
    "List the films or series the catalogue recommends after a title, each saying where it stands",
  request: {
    params: z.object({
      kind: z.enum(CATALOGUE_BROWSE_KINDS),
      id: z.string().regex(/^\d{1,12}$/),
    }),
  },
  responses: requestFailures({
    200: {
      description: "The titles most like it",
      content: { "application/json": { schema: SimilarTitlesSchema } },
    },
  }),
});

const bookAboutRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/book-about",
  tags: ["Requests"],
  summary:
    "Read what Open Library knows of a book, its author, and the books like it, each saying where it stands",
  request: {
    query: z.object({
      title: z.string().trim().min(1).max(300),
      author: z.string().trim().min(1).max(200).optional(),
    }),
  },
  responses: requestFailures({
    200: {
      description: "What is known of the book",
      content: { "application/json": { schema: BookAboutSchema.nullable() } },
    },
  }),
});

const catalogueGenresRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/genres",
  tags: ["Requests"],
  summary: "List the genres a list of films or series can be narrowed to",
  request: { query: z.object({ kind: z.enum(CATALOGUE_BROWSE_KINDS) }) },
  responses: requestFailures({
    200: {
      description: "Each genre, by the id the browse route takes and the name to show",
      content: { "application/json": { schema: z.array(CatalogueGenreSchema) } },
    },
  }),
});

const catalogueSearchRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/search",
  tags: ["Requests"],
  summary: "Search the catalogue for a film, series, artist or album to ask for",
  request: {
    query: z.object({
      query: z.string().trim().min(1).max(200),
      kind: z.enum(CATALOGUE_SEARCH_KINDS),
    }),
  },
  responses: requestFailures({
    ...SOURCE_TROUBLE_RESPONSE,
    200: {
      description: "What was found, each saying where it stands",
      content: { "application/json": { schema: z.array(CatalogueTitleSchema) } },
    },
  }),
});

const catalogueSearchPagesRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/search/pages",
  tags: ["Requests"],
  summary: "List a page of the films or series a search finds to ask for, past what fits a shelf",
  request: {
    query: z.object({
      query: z.string().trim().min(1).max(200),
      kind: z.enum(CATALOGUE_BROWSE_KINDS),
      page: z.coerce.number().int().positive().max(500).default(1),
    }),
  },
  responses: requestFailures({
    200: {
      description: "The page, each title saying where it stands, and whether there is more",
      content: { "application/json": { schema: CataloguePageSchema } },
    },
  }),
});

const missingAlbumsRoute = createRoute({
  method: "post",
  path: "/api/requests/missing-albums/{playlistId}",
  tags: ["Requests"],
  summary: "Find the albums of a playlist’s missing songs, to ask for",
  description:
    "Starts finding the albums the songs a playlist holds but the library does not have are on, or joins the search already under way, and says how far it has got. It carries on after the person has gone, and tells them when it is done where it took a while.",
  request: {
    params: z.object({
      playlistId: z
        .string()
        .uuid()
        .openapi({ param: { name: "playlistId", in: "path" } }),
    }),
  },
  responses: requestFailures({
    200: {
      description: "Each album, found, not found, or still being looked for",
      content: { "application/json": { schema: MissingAlbumsSchema } },
    },
  }),
});

const catalogueTitleRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/title/{kind}/{id}",
  tags: ["Requests"],
  summary: "Describe a title that can be asked for, and say where it stands",
  request: {
    params: z.object({
      kind: z.enum(CATALOGUE_SEARCH_KINDS).openapi({ param: { name: "kind", in: "path" } }),
      id: z
        .string()
        .min(1)
        .max(64)
        .openapi({ param: { name: "id", in: "path" } }),
    }),
  },
  responses: requestFailures({
    ...SOURCE_TROUBLE_RESPONSE,
    200: {
      description: "The title, with its artwork, cast or albums",
      content: { "application/json": { schema: CatalogueTitleDetailSchema } },
    },
  }),
});

const requestProgressRoute = createRoute({
  method: "get",
  path: "/api/requests/progress",
  tags: ["Requests"],
  summary: "Say how the downloads your own requests are waiting on are going",
  responses: requestFailures({
    200: {
      description: "Each of your downloads, how far it has got and how long is left",
      content: { "application/json": { schema: z.array(RequestProgressSchema) } },
    },
  }),
});

const musicCatalogueRoute = createRoute({
  method: "get",
  path: "/api/requests/catalogue/music",
  tags: ["Requests"],
  summary: "Search MusicBrainz for an artist or an album to ask for",
  request: {
    query: z.object({
      query: z.string().trim().min(1).max(200),
      kind: z.enum(MUSIC_CATALOGUE_KINDS),
    }),
  },
  responses: requestFailures({
    ...SOURCE_TROUBLE_RESPONSE,
    200: {
      description: "The artists or albums found, best matches first",
      content: { "application/json": { schema: z.array(MusicCatalogueHitSchema) } },
    },
  }),
});

const draftReleasesRoute = createRoute({
  method: "post",
  path: "/api/requests/media/releases",
  tags: ["Requests"],
  summary: "Search by hand for something before asking for it, making no request",
  request: { body: { content: { "application/json": { schema: MediaRequestAskSchema } } } },
  responses: requestFailures({
    200: {
      description: "The releases for it, best first",
      content: { "application/json": { schema: ReleaseSearchOutcomeSchema } },
    },
  }),
});

const searchMissingRoute = createRoute({
  method: "post",
  path: "/api/requests/media/missing",
  tags: ["Requests"],
  summary: "Search now for everything still wanted, and anything a profile would upgrade",
  responses: requestFailures({
    200: {
      description: "How many requests were searched for",
      content: { "application/json": { schema: MissingSearchSchema.openapi("MissingSearch") } },
    },
  }),
});

const changeMediaRequestRoute = createRoute({
  method: "patch",
  path: "/api/requests/media/{id}",
  tags: ["Requests"],
  summary: "Change the seasons a request asks for, or what a film waits for",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: MediaRequestChangeSchema } } },
  },
  responses: requestFailures(ONE_REQUEST),
});

const removeMediaRequestRoute = createRoute({
  method: "delete",
  path: "/api/requests/media/{id}",
  tags: ["Requests"],
  summary:
    "Remove a request, stopping its downloads and, for whoever manages requesting, deleting the files it filed where asked — or cancel one of your own not yet in the library, which only takes you off it while others want it too",
  request: {
    params: RecordIdParameter,
    query: z.object({
      deleteDownloads: z.enum(["true", "false"]).optional(),
      deleteFiles: z.enum(["true", "false"]).optional(),
    }),
  },
  responses: requestFailures({ 204: { description: "Forgotten" } }),
});

const joinMediaRequestRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/join",
  tags: ["Requests"],
  summary:
    "Want something somebody else has asked for too, so it shows in your requests and you are told when it arrives",
  request: { params: RecordIdParameter },
  responses: requestFailures(ONE_REQUEST),
});

const handedToRoute = createRoute({
  method: "get",
  path: "/api/requests/media/{id}/handed-to",
  tags: ["Requests"],
  summary: "Which connected app a request was handed to, with a link to its page there",
  request: { params: RecordIdParameter },
  responses: requestFailures({
    200: {
      description: "The app it was handed to",
      content: { "application/json": { schema: HandedToSchema } },
    },
  }),
});

const handOffDownloadsRoute = createRoute({
  method: "get",
  path: "/api/requests/media/{id}/hand-off/downloads",
  tags: ["Requests"],
  summary:
    "What the connected app a request was handed to is downloading for it, where Valence controls connected apps",
  request: { params: RecordIdParameter },
  responses: requestFailures({
    200: {
      description: "Its downloads in the app, or none where Valence does not control the app",
      content: { "application/json": { schema: z.array(HandOffDownloadSchema) } },
    },
  }),
});

const decideProfileAskRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/profile-ask",
  tags: ["Requests"],
  summary:
    "Settle a later ask at a higher quality profile: switch the request to it, or keep the one it has",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: ProfileAskDecisionSchema } } },
  },
  responses: requestFailures(ONE_REQUEST),
});

const decideNarrationRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/narration",
  tags: ["Requests"],
  summary: "Choose which narration of a book’s audiobook to fetch, or more than one",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: NarrationDecisionSchema } } },
  },
  responses: requestFailures(ONE_REQUEST),
});

const approveMediaRequestRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/approve",
  tags: ["Requests"],
  summary: "Approve a request, so it is fetched",
  request: { params: RecordIdParameter },
  responses: requestFailures(ONE_REQUEST),
});

const stopRequestDownloadRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/downloads/{downloadId}/stop",
  tags: ["Requests"],
  summary:
    "Stop one of a request’s downloads, then look for another release, wait for one picked by hand, or stop getting what it was for",
  request: {
    params: RecordIdParameter.extend({ downloadId: z.string().min(1) }),
    body: { content: { "application/json": { schema: DownloadStopSchema } } },
  },
  responses: requestFailures(ONE_REQUEST),
});

const followRequestItemsRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/follow",
  tags: ["Requests"],
  summary: "Follow, or stop following, some of the episodes or albums a request waits for",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: MediaRequestFollowSchema } } },
  },
  responses: requestFailures(ONE_REQUEST),
});

const refuseMediaRequestRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/refuse",
  tags: ["Requests"],
  summary: "Refuse a request, saying why where there is a reason worth giving",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: MediaRequestRefusalSchema } } },
  },
  responses: requestFailures(ONE_REQUEST),
});

const SearchScopeQuery = z.object({
  season: z.string().regex(/^\d+$/).optional(),
  episode: z.string().regex(/^\d+$/).optional(),
  indexers: z
    .string()
    .regex(/^[0-9a-f-]*(,[0-9a-f-]+)*$/)
    .max(4000)
    .optional(),
});

const ReleasesQuery = SearchScopeQuery.extend({
  query: z.string().trim().max(200).optional(),
});

const retryMediaRequestRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/retry",
  tags: ["Requests"],
  summary:
    "Try again whatever failed in a request, and search again for what is wanted — the whole request, one season of it, or one episode",
  request: { params: RecordIdParameter, query: SearchScopeQuery },
  responses: requestFailures(ONE_REQUEST),
});

const stopSearchingMediaRequestRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/stop-search",
  tags: ["Requests"],
  summary: "Stop a search under way for a request, taking nothing it found",
  request: { params: RecordIdParameter },
  responses: requestFailures(ONE_REQUEST),
});

const fulfilMediaRequestRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/fulfil",
  tags: ["Requests"],
  summary: "Say a request has been met by hand, such as a book somebody added to the library",
  request: { params: RecordIdParameter },
  responses: requestFailures(ONE_REQUEST),
});

const mediaRequestReleasesRoute = createRoute({
  method: "get",
  path: "/api/requests/media/{id}/releases",
  tags: ["Requests"],
  summary:
    "Search for a request by hand, judging every release found — for the whole request, one season of it in packs, or one episode — by what it would be searched for itself, or by what was typed",
  request: { params: RecordIdParameter, query: ReleasesQuery },
  responses: requestFailures({
    200: {
      description: "The releases for it, best first",
      content: { "application/json": { schema: ReleaseSearchOutcomeSchema } },
    },
  }),
});

const mediaRequestLogRoute = createRoute({
  method: "get",
  path: "/api/requests/media/{id}/log",
  tags: ["Requests"],
  summary: "Read what a request has done: every search, what it found, and what became of it",
  request: { params: RecordIdParameter },
  responses: requestFailures({
    200: {
      description: "What it did, newest first",
      content: { "application/json": { schema: z.array(RequestLogEntrySchema) } },
    },
  }),
});

const mediaRequestNowRoute = createRoute({
  method: "get",
  path: "/api/requests/media/{id}/now",
  tags: ["Requests"],
  summary:
    "Read what a request is doing right now: which indexers it is asking, how its download is going, or what it is filing",
  request: { params: RecordIdParameter },
  responses: requestFailures({
    200: {
      description: "What it is doing, or null when it is doing nothing",
      content: { "application/json": { schema: RequestNowSchema } },
    },
  }),
});

const mediaRequestBlocklistRoute = createRoute({
  method: "get",
  path: "/api/requests/media/{id}/blocklist",
  tags: ["Requests"],
  summary: "List the releases a request will not try again, and why",
  request: { params: RecordIdParameter },
  responses: requestFailures({
    200: {
      description: "What it will not try again, newest first",
      content: { "application/json": { schema: z.array(BlockedReleaseSchema) } },
    },
  }),
});

const liftMediaBlockRoute = createRoute({
  method: "delete",
  path: "/api/requests/media/{id}/blocklist/{blockId}",
  tags: ["Requests"],
  summary: "Let a request try a release it had given up on again",
  request: {
    params: RecordIdParameter.extend({
      blockId: z
        .string()
        .regex(/^[A-Za-z0-9_-]{1,64}$/)
        .openapi({ param: { name: "blockId", in: "path" } }),
    }),
  },
  responses: requestFailures({ 204: { description: "It may be tried again" } }),
});

const decideMediaRequestsRoute = createRoute({
  method: "post",
  path: "/api/requests/media/decide",
  tags: ["Requests"],
  summary: "Approve or refuse several requests at once",
  request: {
    body: { content: { "application/json": { schema: MediaRequestDecisionSchema } } },
  },
  responses: requestFailures({
    200: {
      description: "What was decided, and what could not be",
      content: { "application/json": { schema: MediaRequestDecidedSchema } },
    },
  }),
});

const pickMediaReleaseRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/pick",
  tags: ["Requests"],
  summary: "Fetch the release picked by hand for a request",
  request: {
    params: RecordIdParameter,
    body: { content: { "application/json": { schema: MediaRequestPickSchema } } },
  },
  responses: requestFailures(ONE_REQUEST),
});

const QuestionParameter = RecordIdParameter.extend({
  questionId: z
    .string()
    .uuid()
    .openapi({ param: { name: "questionId", in: "path" } }),
});

const answerAnimeQuestionRoute = createRoute({
  method: "post",
  path: "/api/requests/media/{id}/questions/{questionId}",
  tags: ["Requests"],
  summary: "Say which episodes an anime release holds, and fetch it",
  request: {
    params: QuestionParameter,
    body: { content: { "application/json": { schema: AnimeAnswerSchema } } },
  },
  responses: requestFailures(ONE_REQUEST),
});

const dismissAnimeQuestionRoute = createRoute({
  method: "delete",
  path: "/api/requests/media/{id}/questions/{questionId}",
  tags: ["Requests"],
  summary: "Let a question about an anime release go without fetching it",
  request: { params: QuestionParameter },
  responses: requestFailures(ONE_REQUEST),
});

export {
  addArrAppRoute,
  addDownloadClientRoute,
  addIndexerRoute,
  addQualityProfileRoute,
  adminCatalogueRoute,
  adminCheckRequestsRoute,
  adminRequestsOverviewRoute,
  adminTitleFilesRoute,
  answerAnimeQuestionRoute,
  approveMediaRequestRoute,
  askForMediaRoute,
  bookAboutRoute,
  catalogueBrowseRoute,
  catalogueGenresRoute,
  catalogueSearchPagesRoute,
  catalogueSearchRoute,
  catalogueTitleRoute,
  changeArrAppRoute,
  changeDownloadClientRoute,
  changeGiveUpRulesRoute,
  changeMusicSourcesRoute,
  changeIndexerRoute,
  changeMediaRequestRoute,
  changeQualityProfileRoute,
  decideMediaRequestsRoute,
  decideNarrationRoute,
  decideProfileAskRoute,
  discoverRoute,
  dismissAnimeQuestionRoute,
  draftReleasesRoute,
  fileQueuedDownloadRoute,
  followRequestItemsRoute,
  fulfilMediaRequestRoute,
  handedToRoute,
  handOffDownloadsRoute,
  importArrIndexersRoute,
  joinMediaRequestRoute,
  liftMediaBlockRoute,
  listArrAppsRoute,
  listDefinitionsRoute,
  listDownloadClientsRoute,
  listIndexersRoute,
  listMediaRequestsRoute,
  listQualityProfilesRoute,
  mediaRequestBlocklistRoute,
  mediaRequestLogRoute,
  mediaRequestNowRoute,
  mediaRequestReleasesRoute,
  missingAlbumsRoute,
  musicCatalogueRoute,
  musicChartRoute,
  musicReleasesRoute,
  pauseQueuedDownloadRoute,
  personWorkRoute,
  pickMediaReleaseRoute,
  profilesOnOfferRoute,
  readArrAppChoicesRoute,
  readArrQueueRoute,
  readDefinitionRoute,
  readDownloadQueueRoute,
  readGiveUpRulesRoute,
  readMusicSourcesRoute,
  refreshDefinitionsRoute,
  refuseMediaRequestRoute,
  removeArrAppRoute,
  removeDownloadClientRoute,
  removeIndexerRoute,
  removeMediaRequestRoute,
  removeQualityProfileRoute,
  removeQueuedDownloadRoute,
  reorderQualityProfilesRoute,
  requestProgressRoute,
  requestsAvailabilityRoute,
  resumeQueuedDownloadRoute,
  retryMediaRequestRoute,
  searchMissingRoute,
  searchReleasesRoute,
  sendReleaseRoute,
  seriesSeasonsRoute,
  similarTitlesRoute,
  stopRequestDownloadRoute,
  stopSearchingMediaRequestRoute,
  testArrAppRoute,
  testDownloadClientRoute,
  testIndexerRoute,
  tryArrAppChangeRoute,
  tryArrAppRoute,
  tryDownloadClientChangeRoute,
  tryDownloadClientRoute,
  tryIndexerChangeRoute,
  tryIndexerRoute,
};
