import { createRoute } from "@hono/zod-openapi";
import {
  ForgetSearchSchema,
  RecentSearchListSchema,
  RememberSearchSchema,
} from "@ValenceContracts/schemas/RecentSearch";
import { RefusalSchema } from "@ValenceContracts/schemas/Refusal";

const RecentSearchError = RefusalSchema.openapi("RecentSearchError");

const SIGNED_OUT = {
  description: "Nobody is signed in",
  content: { "application/json": { schema: RecentSearchError } },
};

const listRecentSearchesRoute = createRoute({
  method: "get",
  path: "/api/recent-searches",
  tags: ["Recent searches"],
  summary: "Read what this profile searched for lately, newest first",
  responses: {
    200: {
      description: "The recent searches",
      content: {
        "application/json": { schema: RecentSearchListSchema.openapi("RecentSearchList") },
      },
    },
    401: SIGNED_OUT,
  },
});

const rememberSearchRoute = createRoute({
  method: "post",
  path: "/api/recent-searches",
  tags: ["Recent searches"],
  summary: "Remember a search, moving the same words back to the top",
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: RememberSearchSchema.openapi("RememberSearch") } },
    },
  },
  responses: { 204: { description: "Remembered" }, 401: SIGNED_OUT },
});

const forgetSearchRoute = createRoute({
  method: "delete",
  path: "/api/recent-searches/entry",
  tags: ["Recent searches"],
  summary: "Forget one recent search",
  request: { query: ForgetSearchSchema },
  responses: { 204: { description: "Forgotten" }, 401: SIGNED_OUT },
});

const clearRecentSearchesRoute = createRoute({
  method: "delete",
  path: "/api/recent-searches",
  tags: ["Recent searches"],
  summary: "Forget every recent search",
  responses: { 204: { description: "Forgotten" }, 401: SIGNED_OUT },
});

export {
  listRecentSearchesRoute,
  rememberSearchRoute,
  forgetSearchRoute,
  clearRecentSearchesRoute,
};
