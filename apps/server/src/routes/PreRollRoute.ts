import { createRoute, z } from "@hono/zod-openapi";
import { RefusalSchema } from "@ValenceContracts/schemas/Refusal";
import {
  PreRollChangeSchema,
  PreRollChoiceSchema,
  PreRollMomentSchema,
  PreRollSetupSchema,
} from "@ValenceContracts/schemas/PreRoll";
import { PreRollRuleSchema } from "@ValenceContracts/schemas/PreRollRule";

const PreRollError = RefusalSchema.openapi("PreRollError");

const Setup = PreRollSetupSchema.openapi("PreRollSetup");

const refused = (description: string) => ({
  description,
  content: { "application/json": { schema: PreRollError } },
});

const readPreRollSetupRoute = createRoute({
  method: "get",
  path: "/api/admin/pre-roll",
  tags: ["Admin"],
  summary: "Read whether a clip plays before films and episodes, and which clips there are",
  responses: {
    200: {
      description: "The pre-roll settings, and the clips found in the folder",
      content: { "application/json": { schema: Setup } },
    },
    403: refused("Pre-roll is for administrators who may change the server settings"),
  },
});

const savePreRollSetupRoute = createRoute({
  method: "put",
  path: "/api/admin/pre-roll",
  tags: ["Admin"],
  summary: "Change whether a clip plays before films and episodes, and where the clips are",
  request: {
    body: {
      content: {
        "application/json": { schema: PreRollChangeSchema.openapi("PreRollChange") },
      },
    },
  },
  responses: {
    200: {
      description: "The pre-roll settings as saved, and the clips found in the folder",
      content: { "application/json": { schema: Setup } },
    },
    400: refused("The folder is not a whole path"),
    403: refused("Pre-roll is for administrators who may change the server settings"),
  },
});

const choosePreRollRoute = createRoute({
  method: "get",
  path: "/api/media/{mediaId}/pre-roll",
  tags: ["Playback"],
  summary: "Choose the clips to play around a film or episode, where any should play",
  request: {
    params: z.object({ mediaId: z.string().uuid() }),
    query: z.object({ at: PreRollMomentSchema.default("start") }),
  },
  responses: {
    200: {
      description: "The clips, or nothing",
      content: { "application/json": { schema: PreRollChoiceSchema.openapi("PreRollChoice") } },
    },
    404: refused("No such media item"),
  },
});

const preRollClipRoute = createRoute({
  method: "get",
  path: "/api/pre-roll/{clipId}",
  tags: ["Playback"],
  summary: "Stream a pre-roll clip",
  request: {
    params: z.object({ clipId: z.string().regex(/^[0-9a-f]{16}$/u) }),
  },
  responses: {
    200: { description: "The whole clip" },
    206: { description: "The requested byte range" },
    404: refused("No such clip"),
  },
});

const savePreRollRuleRoute = createRoute({
  method: "put",
  path: "/api/admin/pre-roll/clips/{clipId}",
  tags: ["Admin"],
  summary: "Change when a clip plays, before which titles and for whom",
  request: {
    params: z.object({ clipId: z.string().regex(/^[0-9a-f]{16}$/u) }),
    body: {
      content: { "application/json": { schema: PreRollRuleSchema.openapi("PreRollRule") } },
    },
  },
  responses: {
    200: {
      description: "The setup, with the rule saved",
      content: { "application/json": { schema: Setup } },
    },
    403: refused("Pre-roll is for administrators who may change the server settings"),
    404: refused("No such clip"),
  },
});

const uploadPreRollClipRoute = createRoute({
  method: "post",
  path: "/api/admin/pre-roll/clips",
  tags: ["Admin"],
  summary: "Upload a clip into the pre-roll folder, streamed as the body of the request",
  request: {
    query: z.object({ name: z.string().min(1).max(200) }),
  },
  responses: {
    201: {
      description: "The setup, with the clip in it",
      content: { "application/json": { schema: Setup } },
    },
    400: refused("No folder is set, the name is not a plain file name, or no file was sent"),
    403: refused("Not somebody who may change the server settings, or a folder that is read-only"),
    409: refused("Something of that name is already there"),
    415: refused("Not an MP4, M4V or MOV file"),
    500: refused("The file could not be written"),
  },
});

export {
  choosePreRollRoute,
  preRollClipRoute,
  readPreRollSetupRoute,
  savePreRollRuleRoute,
  savePreRollSetupRoute,
  uploadPreRollClipRoute,
};
