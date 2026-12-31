import { z } from "zod";
import { MessageSchema } from "@ValenceI18n/MessageSchema";
import { PermissionSchema as PluginPermissionSchema } from "@ValenceSDK/manifest/PermissionSchema";
import { PluginNodeSchema } from "@ValenceContracts/schemas/Permission";
import { ReleaseProtocolSchema } from "@ValenceContracts/schemas/Indexer";
import { IconNameSchema } from "@ValenceSDK/surface/IconNameSchema";
import { PluginThemeSchema } from "@ValenceSDK/theme/PluginThemeSchema";
import { SurfaceSchema } from "@ValenceSDK/surface/SurfaceSchema";
import { MediaSummarySchema } from "@ValenceContracts/schemas/Library";

const PluginTrustSchema = z.enum(["official", "trusted", "unsigned"]);

const TrustedKeyIdSchema = z.string().regex(/^[a-z0-9-]{1,40}$/);

const TrustedKeySchema = z.object({
  id: TrustedKeyIdSchema,
  publicKey: z.string().min(1).max(2000),
});

const TrustedKeysSchema = z.object({ keys: z.array(TrustedKeySchema).max(20) });

const PluginSettingSchema = z.object({
  id: z.string(),
  label: z.string(),
  kind: z.enum(["text", "secret", "toggle", "select", "number", "address"]),
  help: z.string().nullable(),
  link: z.object({ label: z.string(), url: z.string() }).nullable().default(null),
  options: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
  min: z.number().nullable().default(null),
  max: z.number().nullable().default(null),
  value: z.union([z.string(), z.boolean(), z.number()]).nullable(),
  isSet: z.boolean(),
});

const PluginSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  description: z.string(),
  author: z.string(),
  homepage: z.string().nullable(),
  iconUrl: z.string().nullable(),
  trust: PluginTrustSchema,
  permissions: z.array(PluginPermissionSchema),
  isSuitableForChildren: z.boolean().default(false),
  pages: z.array(
    z.object({ id: z.string(), title: z.string(), placement: z.enum(["account", "admin"]) }),
  ),
  panels: z.array(z.object({ id: z.string(), title: z.string(), on: z.string() })),
  themes: z.array(z.object({ id: z.string(), name: z.string() })),
  schedules: z.array(z.object({ id: z.string(), label: z.string(), everyMinutes: z.number() })),
  events: z.array(z.string()),
  downloadClients: z
    .array(z.object({ id: z.string(), title: z.string(), protocol: ReleaseProtocolSchema }))
    .default([]),
  sources: z.array(z.object({ id: z.string(), title: z.string() })).default([]),
});

const InstalledPluginSchema = PluginSummarySchema.extend({
  isEnabled: z.boolean(),
  state: z.enum(["running", "stopped", "failed", "idle", "upgrading"]),
  problem: MessageSchema.nullable(),
  settings: z.array(PluginSettingSchema),
  installedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  updateAvailable: z.string().nullable(),
  previousVersion: z.string().nullable(),
  webhooks: z.array(z.object({ id: z.string(), title: z.string(), url: z.string() })),
});

const InstalledPluginsSchema = z.object({
  plugins: z.array(InstalledPluginSchema),
  redirectUri: z.string().nullable(),
  trustedKeys: z.array(TrustedKeySchema.extend({ isFromVariable: z.boolean() })).default([]),
});

const CatalogueListingSchema = z.object({
  isReachable: z.boolean(),
  problem: MessageSchema.nullable(),
  signedBy: z.enum(["official", "trusted"]).nullable().default(null),
  plugins: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string(),
      author: z.string(),
      version: z.string(),
      kinds: z.array(z.enum(["extension", "theme"])),
      permissions: z.array(PluginPermissionSchema),
      iconUrl: z.string().nullable(),
      sourceUrl: z.string(),
      installedVersion: z.string().nullable(),
      isCompatible: z.boolean(),
    }),
  ),
});

const InstallPreviewSchema = z.object({
  token: z.string(),
  permissionsHash: z.string(),
  plugin: PluginSummarySchema,
  trust: PluginTrustSchema,
  warnings: z.array(z.string()),
  replacesVersion: z.string().nullable(),
});

const PluginContributionsSchema = z.object({
  pages: z.array(
    z.object({
      pluginId: z.string(),
      pluginName: z.string(),
      pageId: z.string(),
      title: z.string(),
      placement: z.enum(["account", "admin"]),
      icon: IconNameSchema.nullable(),
    }),
  ),
  panels: z.array(
    z.object({
      pluginId: z.string(),
      pluginName: z.string(),
      panelId: z.string(),
      title: z.string(),
      on: z.string(),
    }),
  ),
  themes: z.array(
    PluginThemeSchema.and(z.object({ pluginId: z.string(), pluginName: z.string() })),
  ),
  downloadClients: z
    .array(
      z.object({
        pluginId: z.string(),
        pluginName: z.string(),
        clientId: z.string(),
        title: z.string(),
        protocol: ReleaseProtocolSchema,
      }),
    )
    .default([]),
  sources: z
    .array(
      z.object({
        pluginId: z.string(),
        pluginName: z.string(),
        sourceId: z.string(),
        title: z.string(),
      }),
    )
    .default([]),
  apps: z.array(z.object({ pluginId: z.string(), pluginName: z.string() })).default([]),
  nodes: z.array(
    z.object({
      node: PluginNodeSchema,
      pluginId: z.string(),
      pluginName: z.string(),
      title: z.string(),
      description: z.string().nullable(),
    }),
  ),
});

const AppPasswordSchema = z.object({
  id: z.string(),
  login: z.string(),
  label: z.string(),
  createdAt: z.string().datetime(),
  lastUsedAt: z.string().datetime().nullable(),
});

const PluginHomeRowsSchema = z.object({
  rows: z.array(
    z.object({
      pluginId: z.string(),
      pluginName: z.string(),
      rowId: z.string(),
      title: z.string(),
      items: z.array(MediaSummarySchema),
    }),
  ),
});

const PluginHomeRowChoicesSchema = z.object({
  rows: z.array(
    z.object({
      pluginId: z.string(),
      pluginName: z.string(),
      rowId: z.string(),
      title: z.string(),
      isChosen: z.boolean(),
    }),
  ),
});

const ChooseHomeRowSchema = z.object({ isChosen: z.boolean() });

const AppPasswordsSchema = z.object({
  address: z.string().url(),
  routes: z.array(z.object({ id: z.string(), title: z.string() })),
  passwords: z.array(AppPasswordSchema),
});

const MadeAppPasswordSchema = z.object({
  address: z.string().url(),
  password: AppPasswordSchema,
  secret: z.string(),
});

const MakeAppPasswordSchema = z.object({ label: z.string().trim().min(1).max(60) });

const PluginRemovalSchema = z.object({
  bytesKept: z.number().int().nonnegative(),
  people: z.number().int().nonnegative(),
  accounts: z.array(
    z.object({
      provider: z.string(),
      connected: z.number().int().positive(),
      isRevoked: z.boolean(),
    }),
  ),
  themes: z.number().int().nonnegative(),
  nodes: z.number().int().nonnegative(),
  webhooks: z.number().int().nonnegative(),
  appPasswords: z.number().int().nonnegative().default(0),
  keepsEarlierVersion: z.boolean(),
});

const PluginChangeSchema = z.object({
  pluginId: z.string(),
  change: z.enum(["installed", "updated", "enabled", "disabled", "settings", "removed"]),
});

const PluginActAnswerSchema = z.object({
  surface: SurfaceSchema.nullable(),
  navigate: z.string().nullable(),
});

type PluginTrust = z.infer<typeof PluginTrustSchema>;
type TrustedKey = z.infer<typeof TrustedKeySchema>;
type InstalledPlugins = z.infer<typeof InstalledPluginsSchema>;
type PluginChange = z.infer<typeof PluginChangeSchema>;
type PluginSetting = z.infer<typeof PluginSettingSchema>;
type PluginSummary = z.infer<typeof PluginSummarySchema>;
type InstalledPlugin = z.infer<typeof InstalledPluginSchema>;
type CatalogueListing = z.infer<typeof CatalogueListingSchema>;
type InstallPreview = z.infer<typeof InstallPreviewSchema>;
type PluginContributions = z.infer<typeof PluginContributionsSchema>;

type PluginRemoval = z.infer<typeof PluginRemovalSchema>;
type PluginActAnswer = z.infer<typeof PluginActAnswerSchema>;

type AppPassword = z.infer<typeof AppPasswordSchema>;

type PluginHomeRows = z.infer<typeof PluginHomeRowsSchema>;

type PluginHomeRowChoices = z.infer<typeof PluginHomeRowChoicesSchema>;

type AppPasswords = z.infer<typeof AppPasswordsSchema>;

type MadeAppPassword = z.infer<typeof MadeAppPasswordSchema>;

export type {
  AppPassword,
  AppPasswords,
  CatalogueListing,
  InstallPreview,
  InstalledPlugin,
  InstalledPlugins,
  MadeAppPassword,
  PluginActAnswer,
  PluginChange,
  PluginContributions,
  PluginHomeRowChoices,
  PluginHomeRows,
  PluginRemoval,
  PluginSetting,
  PluginSummary,
  PluginTrust,
  TrustedKey,
};

export {
  AppPasswordSchema,
  AppPasswordsSchema,
  CatalogueListingSchema,
  ChooseHomeRowSchema,
  InstallPreviewSchema,
  InstalledPluginSchema,
  InstalledPluginsSchema,
  MadeAppPasswordSchema,
  MakeAppPasswordSchema,
  PluginActAnswerSchema,
  PluginChangeSchema,
  PluginContributionsSchema,
  PluginHomeRowChoicesSchema,
  PluginHomeRowsSchema,
  PluginRemovalSchema,
  PluginSettingSchema,
  PluginSummarySchema,
  PluginTrustSchema,
  TrustedKeyIdSchema,
  TrustedKeySchema,
  TrustedKeysSchema,
};
