import { createRoute, z } from "@hono/zod-openapi";
import {
  ApplyAudiobookMatchSchema,
  AudiobookMatchListSchema,
  AudiobookMatchPreviewSchema,
  AudiobookSourceSchema,
  AutoMatchOutcomeSchema,
} from "@ValenceContracts/schemas/AudiobookMatch";
import { RefusalSchema } from "@ValenceContracts/schemas/Refusal";
import { SOURCE_TROUBLE_RESPONSE } from "@ValenceServer/routes/SOURCE_TROUBLE_RESPONSE";

const MatchError = RefusalSchema.openapi("AudiobookMatchError");

const json = <Schema extends z.ZodType>(description: string, schema: Schema) => ({
  description,
  content: { "application/json": { schema } },
});

const refused = { 404: json("Not there, or not for you", MatchError) };

const BookParams = z.object({ bookId: z.string().uuid() });

const searchAudiobookMatchesRoute = createRoute({
  method: "get",
  path: "/api/admin/books/{bookId}/audiobook-matches",
  tags: ["Admin"],
  summary: "Look for the recordings an audiobook could be, in one catalogue or every one set up",
  request: {
    params: BookParams,
    query: z.object({
      source: AudiobookSourceSchema.optional(),
      keywords: z.string().max(500).optional(),
    }),
  },
  responses: {
    200: json("What was found", AudiobookMatchListSchema),
    ...refused,
    ...SOURCE_TROUBLE_RESPONSE,
  },
});

const previewAudiobookMatchRoute = createRoute({
  method: "get",
  path: "/api/admin/books/{bookId}/audiobook-matches/{source}/{matchId}",
  tags: ["Admin"],
  summary: "Compare an audiobook with a recording, field by field",
  request: {
    params: BookParams.extend({
      source: AudiobookSourceSchema,
      matchId: z.string().min(1).max(200),
    }),
  },
  responses: {
    200: json("The comparison", AudiobookMatchPreviewSchema),
    ...refused,
  },
});

const applyAudiobookMatchRoute = createRoute({
  method: "post",
  path: "/api/admin/books/{bookId}/audiobook-match",
  tags: ["Admin"],
  summary: "Take the fields chosen from a recording, and keep them from later scans",
  request: {
    params: BookParams,
    body: { content: { "application/json": { schema: ApplyAudiobookMatchSchema } } },
  },
  responses: {
    200: json("It is matched", z.object({ corrected: z.boolean() }).openapi("AudiobookMatched")),
    ...refused,
  },
});

const autoMatchAudiobookRoute = createRoute({
  method: "post",
  path: "/api/admin/books/{bookId}/audiobook-match/auto",
  tags: ["Admin"],
  summary: "Match an audiobook where one recording clearly fits, or mark it for review",
  request: { params: BookParams },
  responses: {
    200: json("How it went", AutoMatchOutcomeSchema),
    ...refused,
  },
});

export {
  applyAudiobookMatchRoute,
  autoMatchAudiobookRoute,
  previewAudiobookMatchRoute,
  searchAudiobookMatchesRoute,
};
