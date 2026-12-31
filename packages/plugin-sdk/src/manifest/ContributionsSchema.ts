import { z } from "zod";
import { IconNameSchema } from "@ValenceSDK/surface/IconNameSchema";
import { PluginThemeSchema } from "@ValenceSDK/theme/PluginThemeSchema";
import { EVENT_TOPICS } from "@ValenceSDK/manifest/EVENT_TOPICS";
import { LocalIdSchema } from "@ValenceSDK/manifest/LocalIdSchema";
import { RouteSignInSchema } from "@ValenceSDK/manifest/RouteSignInSchema";
import { PANEL_PLACES } from "@ValenceSDK/manifest/PANEL_PLACES";

const ContributionsSchema = z.object({
  pages: z
    .array(
      z.object({
        id: LocalIdSchema,
        title: z.string().min(1).max(40),
        placement: z.enum(["account", "admin"]),
        icon: IconNameSchema.optional(),
        requires: LocalIdSchema.optional(),
      }),
    )
    .max(8)
    .default([]),
  panels: z
    .array(
      z.object({
        id: LocalIdSchema,
        title: z.string().min(1).max(40),
        on: z.enum(PANEL_PLACES),
        requires: LocalIdSchema.optional(),
      }),
    )
    .max(8)
    .default([]),
  themes: z.array(PluginThemeSchema).max(12).default([]),
  schedules: z
    .array(
      z.object({
        id: LocalIdSchema,
        label: z.string().min(1).max(60),
        everyMinutes: z.number().int().min(15).max(10_080),
      }),
    )
    .max(8)
    .default([]),
  events: z.array(z.enum(EVENT_TOPICS)).max(EVENT_TOPICS.length).default([]),
  emits: z
    .array(z.object({ id: LocalIdSchema, title: z.string().min(1).max(80) }))
    .max(12)
    .default([]),
  webhooks: z
    .array(z.object({ id: LocalIdSchema, title: z.string().min(1).max(60) }))
    .max(8)
    .default([]),
  downloadClients: z
    .array(
      z.object({
        id: LocalIdSchema,
        title: z.string().min(1).max(60),
        protocol: z.enum(["torrent", "usenet", "soulseek"]),
      }),
    )
    .max(4)
    .default([]),
  sources: z
    .array(
      z.object({
        id: LocalIdSchema,
        title: z.string().min(1).max(60),
        kinds: z
          .array(z.enum(["film"]))
          .min(1)
          .max(1),
      }),
    )
    .max(4)
    .default([]),
  rows: z
    .array(z.object({ id: LocalIdSchema, title: z.string().min(1).max(40) }))
    .max(4)
    .default([]),
  jobs: z
    .array(z.object({ id: LocalIdSchema, title: z.string().min(1).max(60) }))
    .max(8)
    .default([]),
  routes: z
    .array(
      z.object({
        id: LocalIdSchema,
        title: z.string().min(1).max(60),
        methods: z
          .array(z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]))
          .min(1)
          .max(5),
        signIn: z.array(RouteSignInSchema).min(1).max(4),
      }),
    )
    .max(4)
    .default([]),
  nodes: z
    .array(
      z.object({
        id: LocalIdSchema,
        title: z.string().min(1).max(60),
        description: z.string().max(200).optional(),
      }),
    )
    .max(20)
    .default([]),
});

type Contributions = z.infer<typeof ContributionsSchema>;

export type { Contributions };

export { ContributionsSchema };
