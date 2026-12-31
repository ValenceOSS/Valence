import { createRoute, z } from "@hono/zod-openapi";
import { RefusalSchema } from "@ValenceContracts/schemas/Refusal";
import { BookMatchListSchema } from "@ValenceContracts/schemas/BookMatch";
import { MusicCatalogueHitSchema } from "@ValenceContracts/schemas/MediaRequest";
import { SOURCE_TROUBLE_RESPONSE } from "@ValenceServer/routes/SOURCE_TROUBLE_RESPONSE";

const CorrectionError = RefusalSchema.openapi("CorrectionError");

const json = <Schema extends z.ZodType>(description: string, schema: Schema) => ({
  description,
  content: { "application/json": { schema } },
});

const refused = {
  404: json("Not there, or not for you", CorrectionError),
};

const Corrected = z.object({ corrected: z.boolean() }).openapi("Corrected");

const searchBookMatchesRoute = createRoute({
  method: "get",
  path: "/api/admin/books/matches",
  tags: ["Admin"],
  summary: "Search Open Library for what a book really is",
  request: { query: z.object({ q: z.string().max(200) }) },
  responses: {
    200: json("What was found", BookMatchListSchema.openapi("BookMatchList")),
    ...refused,
    ...SOURCE_TROUBLE_RESPONSE,
  },
});

const correctBookRoute = createRoute({
  method: "post",
  path: "/api/admin/books/{bookId}/match",
  tags: ["Admin"],
  summary: "Say which Open Library work a book is",
  request: {
    params: z.object({ bookId: z.string().uuid() }),
    body: {
      content: {
        "application/json": { schema: z.object({ openLibraryId: z.number().int().positive() }) },
      },
    },
  },
  responses: { 200: json("It is corrected", Corrected), ...refused },
});

const forgetBookCorrectionRoute = createRoute({
  method: "delete",
  path: "/api/admin/books/{bookId}/match",
  tags: ["Admin"],
  summary: "Go back to what a book’s file says it is, from the next scan",
  request: { params: z.object({ bookId: z.string().uuid() }) },
  responses: { 200: json("The correction is forgotten", Corrected), ...refused },
});

const searchAlbumMatchesRoute = createRoute({
  method: "get",
  path: "/api/admin/music/albums/matches",
  tags: ["Admin"],
  summary: "Search MusicBrainz for what record an album really is",
  request: { query: z.object({ q: z.string().max(200) }) },
  responses: {
    200: json("What was found", z.object({ matches: z.array(MusicCatalogueHitSchema) })),
    ...refused,
    ...SOURCE_TROUBLE_RESPONSE,
  },
});

const correctAlbumRoute = createRoute({
  method: "post",
  path: "/api/admin/music/albums/{albumId}/match",
  tags: ["Admin"],
  summary: "Say which record an album is, and take its cover",
  request: {
    params: z.object({ albumId: z.string().uuid() }),
    body: {
      content: {
        "application/json": {
          schema: z.object({
            releaseGroupId: z.string().uuid(),
            title: z.string().min(1),
            artist: z.string().nullable(),
          }),
        },
      },
    },
  },
  responses: { 200: json("It is corrected", Corrected), ...refused },
});

const forgetAlbumCorrectionRoute = createRoute({
  method: "delete",
  path: "/api/admin/music/albums/{albumId}/match",
  tags: ["Admin"],
  summary: "Go back to what an album’s files say, from the next scan",
  request: { params: z.object({ albumId: z.string().uuid() }) },
  responses: { 200: json("The correction is forgotten", Corrected), ...refused },
});

const ArtistParams = z.object({ artistId: z.string().uuid() });

const listArtistAliasesRoute = createRoute({
  method: "get",
  path: "/api/admin/music/artists/{artistId}/aliases",
  tags: ["Admin"],
  summary: "List the names merged into an artist",
  request: { params: ArtistParams },
  responses: {
    200: json("The names", z.object({ names: z.array(z.string()) }).openapi("ArtistAliases")),
    ...refused,
  },
});

const mergeArtistsRoute = createRoute({
  method: "post",
  path: "/api/admin/music/artists/{artistId}/merge",
  tags: ["Admin"],
  summary: "Merge other artists into an artist, keeping their names for later scans",
  request: {
    params: ArtistParams,
    body: {
      content: {
        "application/json": {
          schema: z.object({ artistIds: z.array(z.string().uuid()).min(1).max(100) }),
        },
      },
    },
  },
  responses: {
    200: json("They are merged", z.object({ merged: z.boolean() }).openapi("ArtistsMerged")),
    ...refused,
  },
});

const separateArtistAliasRoute = createRoute({
  method: "delete",
  path: "/api/admin/music/artists/{artistId}/aliases",
  tags: ["Admin"],
  summary: "Separate a merged name from an artist, reading its tracks again",
  request: { params: ArtistParams, query: z.object({ name: z.string().min(1).max(500) }) },
  responses: {
    200: json(
      "The name is separated",
      z.object({ jobId: z.string().nullable() }).openapi("ArtistAliasSeparated"),
    ),
    ...refused,
  },
});

const searchArtistMatchesRoute = createRoute({
  method: "get",
  path: "/api/admin/music/artists/matches",
  tags: ["Admin"],
  summary: "Search MusicBrainz for which artist one in the library really is",
  request: { query: z.object({ q: z.string().max(200) }) },
  responses: {
    200: json("What was found", z.object({ matches: z.array(MusicCatalogueHitSchema) })),
    ...refused,
    ...SOURCE_TROUBLE_RESPONSE,
  },
});

const ArtistMatched = z.object({ artistId: z.string() }).openapi("ArtistMatched");

const matchArtistRoute = createRoute({
  method: "put",
  path: "/api/admin/music/artists/{artistId}/match",
  tags: ["Admin"],
  summary: "Say which MusicBrainz artist an artist is, merging it into one already known as that",
  request: {
    params: ArtistParams,
    body: {
      content: { "application/json": { schema: z.object({ musicBrainzId: z.string().uuid() }) } },
    },
  },
  responses: { 200: json("It is matched, and the artist it now is", ArtistMatched), ...refused },
});

const forgetArtistMatchRoute = createRoute({
  method: "delete",
  path: "/api/admin/music/artists/{artistId}/match",
  tags: ["Admin"],
  summary: "Forget which MusicBrainz artist an artist is, so its files say again",
  request: { params: ArtistParams },
  responses: { 200: json("The match is forgotten", ArtistMatched), ...refused },
});

export {
  correctAlbumRoute,
  correctBookRoute,
  forgetAlbumCorrectionRoute,
  forgetArtistMatchRoute,
  forgetBookCorrectionRoute,
  listArtistAliasesRoute,
  matchArtistRoute,
  mergeArtistsRoute,
  searchAlbumMatchesRoute,
  searchArtistMatchesRoute,
  searchBookMatchesRoute,
  separateArtistAliasRoute,
};
