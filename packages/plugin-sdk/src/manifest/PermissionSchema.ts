import { z } from "zod";
import { AccountProviderSchema } from "@ValenceSDK/manifest/AccountProviderSchema";
import { HostnameSchema } from "@ValenceSDK/manifest/HostnameSchema";
import { LinkHostSchema } from "@ValenceSDK/manifest/LinkHostSchema";

const MAX_STORAGE_BYTES = 50_000_000;

const PermissionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("network"),
    hosts: z.array(HostnameSchema).min(1).max(20),
  }),
  z.object({
    kind: z.literal("links"),
    hosts: z.array(LinkHostSchema).min(1).max(20),
  }),
  z.object({
    kind: z.literal("local"),
    setting: z.string().regex(/^[a-z][a-zA-Z0-9]{0,39}$/),
  }),
  z.object({ kind: z.literal("library"), access: z.enum(["read", "everything"]) }),
  z.object({
    kind: z.literal("viewing"),
    access: z.enum(["read", "write"]),
    household: z.boolean().optional(),
  }),
  z.object({ kind: z.literal("requests"), access: z.literal("create") }),
  z.object({ kind: z.literal("playlists"), access: z.enum(["read", "write"]) }),
  z.object({
    kind: z.literal("storage"),
    quotaBytes: z.number().int().positive().max(MAX_STORAGE_BYTES),
  }),
  z.object({
    kind: z.literal("accounts"),
    providers: z.array(AccountProviderSchema).min(1).max(4),
  }),
  z.object({ kind: z.literal("notifications") }),
  z.object({ kind: z.literal("webhooks") }),
  z.object({ kind: z.literal("emits") }),
  z.object({ kind: z.literal("routes"), public: z.boolean().default(false) }),
]);

type Permission = z.infer<typeof PermissionSchema>;

type PermissionKind = Permission["kind"];

export type { Permission, PermissionKind };

export { PermissionSchema };
