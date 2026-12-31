import { z } from "zod";
import { EVENT_PERMISSIONS } from "@ValenceSDK/manifest/EVENT_PERMISSIONS";
import { mayHearEvent } from "@ValenceSDK/manifest/mayHearEvent";
import { ContributionsSchema } from "@ValenceSDK/manifest/ContributionsSchema";
import { HttpsUrlSchema } from "@ValenceSDK/manifest/HttpsUrlSchema";
import { PermissionSchema } from "@ValenceSDK/manifest/PermissionSchema";
import { API_VERSION_RANGE } from "@ValenceSDK/manifest/API_VERSION_RANGE";
import { PluginVersionSchema } from "@ValenceSDK/manifest/PluginVersionSchema";

const TOPICS_FROM_1_4 = new Set([
  "playback.paused",
  "playback.resumed",
  "playback.progress",
  "session.started",
  "session.ended",
  "requests.made",
  "requests.approved",
  "requests.refused",
]);

const HIDDEN_CHARACTERS = /[\p{Cc}\p{Cf}]/u;

const PluginManifestSchema = z
  .object({
    manifestVersion: z.literal(2),
    id: z
      .string()
      .min(3)
      .max(64)
      .regex(/^[a-z][a-z0-9-]*$/, "Plugin ids are lower-case kebab-case"),
    name: z.string().min(1).max(60),
    version: PluginVersionSchema,
    apiVersion: z.string().regex(API_VERSION_RANGE, "apiVersion is a semver range such as ^1.0"),
    author: z.object({ name: z.string().min(1).max(80), url: HttpsUrlSchema.optional() }),
    description: z.string().min(1).max(500),
    homepage: HttpsUrlSchema.optional(),
    icon: z
      .string()
      .regex(/^[a-z0-9-]+\.(png|jpg|webp)$/)
      .optional(),
    suitableForChildren: z.boolean().optional(),
    permissions: z.array(PermissionSchema).max(16).default([]),
    contributes: ContributionsSchema.default({
      pages: [],
      panels: [],
      themes: [],
      schedules: [],
      events: [],
      webhooks: [],
      emits: [],
      downloadClients: [],
      sources: [],
      routes: [],
      jobs: [],
      rows: [],
      nodes: [],
    }),
    entry: z
      .string()
      .regex(/^[a-z0-9/_-]+\.js$/)
      .optional(),
    settings: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z][a-zA-Z0-9]{0,39}$/),
          label: z.string().min(1).max(60),
          kind: z.enum(["text", "secret", "toggle", "select", "number", "address"]),
          help: z.string().max(200).optional(),
          link: z.object({ label: z.string().min(1).max(60), url: HttpsUrlSchema }).optional(),
          options: z
            .array(z.object({ value: z.string().min(1).max(60), label: z.string().min(1).max(60) }))
            .min(1)
            .max(50)
            .optional(),
          min: z.number().finite().optional(),
          max: z.number().finite().optional(),
        }),
      )
      .max(16)
      .default([]),
  })
  .superRefine((manifest, context) => {
    const kinds = manifest.permissions.map((permission) => permission.kind);
    const network = manifest.permissions.flatMap((permission) =>
      permission.kind === "network" ? permission.hosts : [],
    );
    const runs =
      manifest.contributes.pages.length > 0 ||
      manifest.contributes.panels.length > 0 ||
      manifest.contributes.schedules.length > 0 ||
      manifest.contributes.events.length > 0 ||
      manifest.contributes.webhooks.length > 0 ||
      manifest.contributes.emits.length > 0 ||
      manifest.contributes.downloadClients.length > 0 ||
      manifest.contributes.sources.length > 0 ||
      manifest.contributes.routes.length > 0 ||
      manifest.contributes.jobs.length > 0 ||
      manifest.contributes.rows.length > 0 ||
      manifest.permissions.length > 0;

    if (new Set(kinds).size !== kinds.length) {
      context.addIssue({ code: "custom", message: "Each permission is declared once" });
    }

    if (runs && manifest.entry === undefined) {
      context.addIssue({
        code: "custom",
        path: ["entry"],
        message:
          "A plugin with pages, panels, schedules, events, webhooks, download clients, sources, routes, jobs, rows or permissions names its entry",
      });
    }

    for (const permission of manifest.permissions) {
      if (
        permission.kind === "local" &&
        !manifest.settings.some(
          (setting) => setting.id === permission.setting && setting.kind === "address",
        )
      ) {
        context.addIssue({
          code: "custom",
          path: ["permissions"],
          message: `The local service is read from ${permission.setting}, which is not declared as an address setting`,
        });
      }
    }

    for (const permission of manifest.permissions) {
      if (permission.kind !== "accounts") {
        continue;
      }

      for (const provider of permission.providers) {
        for (const address of [
          provider.authorizeUrl,
          provider.tokenUrl,
          ...(provider.revokeUrl === undefined ? [] : [provider.revokeUrl]),
        ]) {
          if (!network.includes(new URL(address).hostname)) {
            context.addIssue({
              code: "custom",
              path: ["permissions"],
              message: `${new URL(address).hostname} is used by ${provider.name} but not listed under network`,
            });
          }
        }

        for (const setting of [provider.clientIdSetting, provider.clientSecretSetting]) {
          if (setting !== undefined && !manifest.settings.some((each) => each.id === setting)) {
            context.addIssue({
              code: "custom",
              path: ["settings"],
              message: `${provider.name} reads the setting ${setting}, which is not declared`,
            });
          }
        }
      }
    }

    const ids = [
      ...manifest.contributes.pages.map((page) => `page:${page.id}`),
      ...manifest.contributes.panels.map((panel) => `panel:${panel.id}`),
      ...manifest.contributes.themes.map((theme) => `theme:${theme.id}`),
      ...manifest.contributes.schedules.map((schedule) => `schedule:${schedule.id}`),
      ...manifest.contributes.downloadClients.map((client) => `downloadClient:${client.id}`),
      ...manifest.contributes.sources.map((source) => `source:${source.id}`),
      ...manifest.contributes.jobs.map((job) => `job:${job.id}`),
      ...manifest.contributes.rows.map((row) => `row:${row.id}`),
    ];

    if (new Set(ids).size !== ids.length) {
      context.addIssue({ code: "custom", message: "Each contribution id is used once" });
    }

    for (const topic of manifest.contributes.events) {
      if (!mayHearEvent(manifest.permissions, topic)) {
        context.addIssue({
          code: "custom",
          path: ["contributes", "events"],
          message: `Hearing ${topic} needs the ${EVENT_PERMISSIONS[topic]} permission`,
        });
      }
    }

    if (manifest.contributes.webhooks.length > 0 && !kinds.includes("webhooks")) {
      context.addIssue({
        code: "custom",
        path: ["contributes", "webhooks"],
        message: "Receiving webhooks needs the webhooks permission",
      });
    }

    if (manifest.contributes.emits.length > 0 && !kinds.includes("emits")) {
      context.addIssue({
        code: "custom",
        path: ["contributes", "emits"],
        message: "Sending events to Valence’s webhooks needs the emits permission",
      });
    }

    const emitted = manifest.contributes.emits.map((emit) => emit.id);

    if (new Set(emitted).size !== emitted.length) {
      context.addIssue({ code: "custom", message: "Each emitted event id is used once" });
    }

    const [major = 0, minor = 0] = manifest.apiVersion
      .replace(/^[\^~]/, "")
      .split(".")
      .map(Number);
    const choosesPkce = manifest.permissions.some(
      (permission) =>
        permission.kind === "accounts" &&
        permission.providers.some((provider) => provider.pkce !== undefined),
    );

    if (choosesPkce && (major < 1 || (major === 1 && minor < 3))) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: "Choosing a PKCE method needs apiVersion ^1.3, since older servers ignore it",
      });
    }

    const handsOverFiles =
      manifest.contributes.downloadClients.length > 0 || manifest.contributes.sources.length > 0;
    const handsOverLinks =
      manifest.contributes.downloadClients.some((offered) => offered.protocol !== "soulseek") ||
      manifest.contributes.sources.length > 0;

    if (handsOverLinks && !kinds.includes("links")) {
      context.addIssue({
        code: "custom",
        path: ["permissions"],
        message: "A download client or a source lists the hosts its files come from under links",
      });
    }

    if (handsOverFiles && (major < 1 || (major === 1 && minor < 4))) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message:
          "A download client or a source needs apiVersion ^1.4, since older servers ignore it",
      });
    }

    const readsEverything = manifest.permissions.some(
      (permission) => permission.kind === "library" && permission.access === "everything",
    );

    if (readsEverything && (major < 1 || (major === 1 && minor < 4))) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: "Reading every library needs apiVersion ^1.4, since older servers refuse it",
      });
    }

    const routes = manifest.contributes.routes;
    const answering = manifest.permissions.find((permission) => permission.kind === "routes");

    if (routes.length > 0 && answering === undefined) {
      context.addIssue({
        code: "custom",
        path: ["contributes", "routes"],
        message: "Answering requests from outside Valence needs the routes permission",
      });
    }

    if (
      routes.some((route) => route.signIn.some((signIn) => signIn.kind === "public")) &&
      answering !== undefined &&
      !answering.public
    ) {
      context.addIssue({
        code: "custom",
        path: ["permissions"],
        message: "A route anybody may call without signing in needs the routes permission public",
      });
    }

    if (new Set(routes.map((route) => route.id)).size !== routes.length) {
      context.addIssue({ code: "custom", message: "Each route id is used once" });
    }

    if (routes.length > 0 && (major < 1 || (major === 1 && minor < 4))) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: "Answering requests needs apiVersion ^1.4, since older servers ignore it",
      });
    }

    const before14 = major < 1 || (major === 1 && minor < 4);
    const before16 = major < 1 || (major === 1 && minor < 6);
    const before17 = major < 1 || (major === 1 && minor < 7);

    if (manifest.suitableForChildren === true && before17) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message:
          "Being suitable for children needs apiVersion ^1.7, since older servers keep every plugin away from them",
      });
    }

    if (
      manifest.contributes.downloadClients.some((offered) => offered.protocol === "soulseek") &&
      before16
    ) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: "A Soulseek download client needs apiVersion ^1.6, since older servers refuse it",
      });
    }

    if (kinds.includes("local") && before16) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: "A local service needs apiVersion ^1.6, since older servers refuse it",
      });
    }
    const newTopics = manifest.contributes.events.filter((topic) => TOPICS_FROM_1_4.has(topic));

    if (newTopics.length > 0 && before14) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: `Hearing ${newTopics.join(", ")} needs apiVersion ^1.4, since older servers refuse it`,
      });
    }

    const hearsEverybody = manifest.permissions.some(
      (permission) => permission.kind === "viewing" && permission.household === true,
    );

    if (hearsEverybody && before14) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message:
          "Hearing everybody on the server needs apiVersion ^1.4, since older servers ignore it",
      });
    }

    if (manifest.contributes.panels.some((panel) => panel.on === "book") && before14) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: "A panel on a book needs apiVersion ^1.4, since older servers refuse it",
      });
    }

    const hasRows = manifest.contributes.rows.length > 0;

    if (hasRows && manifest.name.trim().toLowerCase() === "valence") {
      context.addIssue({
        code: "custom",
        path: ["name"],
        message: "A plugin with rows on the home page may not call itself Valence",
      });
    }

    for (const shown of hasRows
      ? [manifest.name, ...manifest.contributes.rows.map((row) => row.title)]
      : []) {
      if (HIDDEN_CHARACTERS.test(shown)) {
        context.addIssue({
          code: "custom",
          path: ["name"],
          message: `${shown} holds characters that are never seen, which a name or a row may not`,
        });
      }
    }

    if (manifest.contributes.rows.length > 0 && !kinds.includes("library")) {
      context.addIssue({
        code: "custom",
        path: ["contributes", "rows"],
        message: "A row on the home page needs the library permission",
      });
    }

    if (manifest.contributes.rows.length > 0 && before14) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: "A row on the home page needs apiVersion ^1.4, since older servers ignore it",
      });
    }

    if (manifest.contributes.jobs.length > 0 && before14) {
      context.addIssue({
        code: "custom",
        path: ["apiVersion"],
        message: "Queued jobs need apiVersion ^1.4, since older servers ignore them",
      });
    }

    for (const setting of manifest.settings) {
      const values = (setting.options ?? []).map((option) => option.value);

      if ((setting.kind === "select") !== (setting.options !== undefined)) {
        context.addIssue({
          code: "custom",
          path: ["settings"],
          message: `${setting.label} lists options only if it is a select`,
        });
      }

      if (new Set(values).size !== values.length) {
        context.addIssue({
          code: "custom",
          path: ["settings"],
          message: `${setting.label} lists each option once`,
        });
      }

      if (setting.kind !== "number" && (setting.min !== undefined || setting.max !== undefined)) {
        context.addIssue({
          code: "custom",
          path: ["settings"],
          message: `${setting.label} has a least or most only if it is a number`,
        });
      }

      if (setting.min !== undefined && setting.max !== undefined && setting.min > setting.max) {
        context.addIssue({
          code: "custom",
          path: ["settings"],
          message: `${setting.label} has a least larger than its most`,
        });
      }

      if (setting.kind === "address" && before16) {
        context.addIssue({
          code: "custom",
          path: ["apiVersion"],
          message: "An address setting needs apiVersion ^1.6, since older servers refuse it",
        });
      }

      if ((setting.kind === "select" || setting.kind === "number") && before14) {
        context.addIssue({
          code: "custom",
          path: ["apiVersion"],
          message:
            "A select or number setting needs apiVersion ^1.4, since older servers refuse it",
        });
      }
    }

    const hooks = manifest.contributes.webhooks.map((hook) => hook.id);

    if (new Set(hooks).size !== hooks.length) {
      context.addIssue({ code: "custom", message: "Each webhook id is used once" });
    }

    const nodes = manifest.contributes.nodes.map((node) => node.id);

    if (new Set(nodes).size !== nodes.length) {
      context.addIssue({ code: "custom", message: "Each permission node is declared once" });
    }

    for (const place of [...manifest.contributes.pages, ...manifest.contributes.panels]) {
      if (place.requires !== undefined && !nodes.includes(place.requires)) {
        context.addIssue({
          code: "custom",
          path: ["contributes"],
          message: `${place.title} requires ${place.requires}, which is not declared under nodes`,
        });
      }
    }
  });

type PluginManifest = z.infer<typeof PluginManifestSchema>;

type PluginManifestInput = z.input<typeof PluginManifestSchema>;

export type { PluginManifest, PluginManifestInput };

export { PluginManifestSchema };
