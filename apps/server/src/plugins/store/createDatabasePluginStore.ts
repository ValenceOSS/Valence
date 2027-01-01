import { and, asc, count, eq, like, ne, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import { PluginTrustSchema } from "@ValenceContracts/schemas/Plugin";
import { PluginManifestSchema } from "@ValenceSDK/manifest/PluginManifestSchema";
import {
  pluginConnection,
  pluginCredential,
  pluginHomeRow,
  pluginKeptFromChild,
  pluginHook,
  pluginInstallation,
  pluginPrevious,
  pluginPreviousStorage,
  pluginProfile,
  pluginSecret,
  pluginStorage,
  rolePermission,
} from "@ValenceServer/db/Schema";
import { countAffected } from "@ValenceDatabase/countAffected";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import { likeLiterally } from "@ValenceDatabase/likeLiterally";
import { upsert } from "@ValenceDatabase/upsert";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type {
  ConnectionRecord,
  CredentialRecord,
  InstalledRecord,
  PluginStore,
} from "@ValenceServer/plugins/store/PluginStore";

const SettingsSchema = z.record(z.string(), z.union([z.string(), z.boolean(), z.number()]));

const KeptStorageSchema = z.array(
  z.object({ key: z.string(), value: JsonValueSchema, bytes: z.number().int().nonnegative() }),
);

/**
 * A credential row as the store hands it out, its moments written as ISO dates.
 *
 * @param row - The row.
 * @returns The record.
 */
const asCredential = (row: {
  id: string;
  pluginId: string;
  profileId: string;
  login: string;
  label: string;
  secretHash: string;
  sealedSecret: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}): CredentialRecord => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
  lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
});

/**
 * Installed plugins, what each keeps and who connected to it, held in the database. A row whose manifest
 * no longer reads is left out rather than trusted, which is what an older server does with a plugin
 * written for a newer one.
 *
 * @param db - The database.
 * @returns The store.
 */
const createDatabasePluginStore = (db: AnyValenceDatabase): PluginStore => {
  const readRow = (
    row: typeof pluginInstallation.$inferSelect,
    previousVersion: string | null,
  ): InstalledRecord[] => {
    const manifest = PluginManifestSchema.safeParse(row.manifest);
    const trust = PluginTrustSchema.safeParse(row.trust);
    const settings = SettingsSchema.safeParse(row.settings);

    if (!manifest.success || !trust.success) {
      return [];
    }

    return [
      {
        id: row.id,
        version: row.version,
        trust: trust.data,
        manifest: manifest.data,
        packageBase64: row.package,
        sha256: row.sha256,
        isEnabled: row.isEnabled,
        settings: settings.success ? settings.data : {},
        installedBy: row.installedBy,
        installedAt: row.installedAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        problem: row.problem,
        previousVersion,
      },
    ];
  };

  const connectionFrom = (row: typeof pluginConnection.$inferSelect): ConnectionRecord => ({
    pluginId: row.pluginId,
    profileId: row.profileId,
    provider: row.provider,
    accessToken: row.accessToken,
    refreshToken: row.refreshToken,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    account: row.account,
  });

  const previousVersions = async (): Promise<Map<string, string>> =>
    new Map(
      (
        await db
          .select({ pluginId: pluginPrevious.pluginId, version: pluginPrevious.version })
          .from(pluginPrevious)
      ).map((row) => [row.pluginId, row.version]),
    );

  return {
    list: async () => {
      const earlier = await previousVersions();

      return (
        await db.select().from(pluginInstallation).orderBy(asc(pluginInstallation.id))
      ).flatMap((row) => readRow(row, earlier.get(row.id) ?? null));
    },
    manifests: async () =>
      (
        await db
          .select({
            id: pluginInstallation.id,
            isEnabled: pluginInstallation.isEnabled,
            manifest: pluginInstallation.manifest,
          })
          .from(pluginInstallation)
          .orderBy(asc(pluginInstallation.id))
      ).flatMap((row) => {
        const manifest = PluginManifestSchema.safeParse(row.manifest);

        return manifest.success
          ? [{ id: row.id, isEnabled: row.isEnabled, manifest: manifest.data }]
          : [];
      }),
    read: async (id) => {
      const [row] = await db.select().from(pluginInstallation).where(eq(pluginInstallation.id, id));
      const [earlier] = await db
        .select({ version: pluginPrevious.version })
        .from(pluginPrevious)
        .where(eq(pluginPrevious.pluginId, id));

      return row === undefined ? null : (readRow(row, earlier?.version ?? null)[0] ?? null);
    },
    save: async (record) => {
      const row = {
        id: record.id,
        version: record.version,
        trust: record.trust,
        manifest: record.manifest,
        package: record.packageBase64,
        sha256: record.sha256,
        isEnabled: record.isEnabled,
        settings: record.settings,
        installedBy: record.installedBy,
        updatedAt: new Date(),
        problem: null,
      };

      await upsert(db, pluginInstallation, {
        values: [row],
        target: pluginInstallation.id,
        set: row,
      });
    },
    readHooks: async (pluginId) =>
      Object.fromEntries(
        (
          await db
            .select({ hookId: pluginHook.hookId, secret: pluginHook.secret })
            .from(pluginHook)
            .where(eq(pluginHook.pluginId, pluginId))
        ).map((row) => [row.hookId, row.secret]),
      ),
    saveHook: async (pluginId, hookId, secret) => {
      await upsert(db, pluginHook, {
        values: [{ pluginId, hookId, secret }],
        target: [pluginHook.pluginId, pluginHook.hookId],
        set: { secret },
      });
    },
    forgetHooksExcept: async (pluginId, keep) => {
      await db
        .delete(pluginHook)
        .where(
          keep.length === 0
            ? eq(pluginHook.pluginId, pluginId)
            : and(eq(pluginHook.pluginId, pluginId), notInArray(pluginHook.hookId, [...keep])),
        );
    },
    forgetPrevious: async (id) => {
      await db.delete(pluginPreviousStorage).where(eq(pluginPreviousStorage.pluginId, id));
      await db.delete(pluginPrevious).where(eq(pluginPrevious.pluginId, id));
    },
    keepPrevious: async (id) =>
      db.transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(pluginInstallation)
          .where(eq(pluginInstallation.id, id));

        if (row === undefined) {
          return false;
        }

        const kept = {
          version: row.version,
          trust: row.trust,
          manifest: row.manifest,
          package: row.package,
          sha256: row.sha256,
          storage: [],
          settings: row.settings,
          keptAt: new Date(),
        };

        await upsert(tx, pluginPrevious, {
          values: [{ pluginId: id, ...kept }],
          target: pluginPrevious.pluginId,
          set: kept,
        });
        await tx.delete(pluginPreviousStorage).where(eq(pluginPreviousStorage.pluginId, id));
        await tx.insert(pluginPreviousStorage).select(
          tx
            .select({
              pluginId: pluginStorage.pluginId,
              key: pluginStorage.key,
              value: pluginStorage.value,
              bytes: pluginStorage.bytes,
            })
            .from(pluginStorage)
            .where(eq(pluginStorage.pluginId, id)),
        );

        return true;
      }),
    restorePrevious: async (id) =>
      db.transaction(async (tx) => {
        const [earlier] = await tx
          .select()
          .from(pluginPrevious)
          .where(eq(pluginPrevious.pluginId, id));
        const storage = KeptStorageSchema.safeParse(earlier?.storage);
        const settings = SettingsSchema.safeParse(earlier?.settings);

        if (earlier === undefined || !storage.success) {
          return false;
        }

        const restored = await tx
          .update(pluginInstallation)
          .set({
            version: earlier.version,
            trust: earlier.trust,
            manifest: earlier.manifest,
            package: earlier.package,
            sha256: earlier.sha256,
            ...(settings.success ? { settings: settings.data } : {}),
            problem: null,
            updatedAt: new Date(),
          })
          .where(eq(pluginInstallation.id, id));

        if (countAffected(restored) === 0) {
          return false;
        }

        await tx.delete(pluginStorage).where(eq(pluginStorage.pluginId, id));

        if (storage.data.length > 0) {
          await tx
            .insert(pluginStorage)
            .values(storage.data.map((kept) => ({ pluginId: id, ...kept })));
        }

        await tx.insert(pluginStorage).select(
          tx
            .select({
              pluginId: pluginPreviousStorage.pluginId,
              key: pluginPreviousStorage.key,
              value: pluginPreviousStorage.value,
              bytes: pluginPreviousStorage.bytes,
              updatedAt: sql<Date>`CURRENT_TIMESTAMP`.as("updatedAt"),
            })
            .from(pluginPreviousStorage)
            .where(eq(pluginPreviousStorage.pluginId, id)),
        );
        await tx.delete(pluginPreviousStorage).where(eq(pluginPreviousStorage.pluginId, id));
        await tx.delete(pluginPrevious).where(eq(pluginPrevious.pluginId, id));

        return true;
      }),
    change: async (id, changes) => {
      const changed = await db
        .update(pluginInstallation)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(pluginInstallation.id, id));

      return countAffected(changed) > 0;
    },
    remove: async (id) =>
      db.transaction(async (tx) => {
        const removed = await tx.delete(pluginInstallation).where(eq(pluginInstallation.id, id));

        if (countAffected(removed) === 0) {
          return false;
        }

        await tx
          .delete(rolePermission)
          .where(like(rolePermission.permission, `plugin.${likeLiterally(id)}.%`));

        return true;
      }),
    readValue: async (pluginId, key) => {
      const [row] = await db
        .select({ value: pluginStorage.value })
        .from(pluginStorage)
        .where(and(eq(pluginStorage.pluginId, pluginId), eq(pluginStorage.key, key)));
      const read = JsonValueSchema.safeParse(row?.value ?? null);

      return read.success ? read.data : null;
    },
    writeValue: async (pluginId, key, value, bytes) => {
      await upsert(db, pluginStorage, {
        values: [{ pluginId, key, value, bytes }],
        target: [pluginStorage.pluginId, pluginStorage.key],
        set: { value, bytes, updatedAt: new Date() },
      });
    },
    forgetValue: async (pluginId, key) => {
      await db
        .delete(pluginStorage)
        .where(and(eq(pluginStorage.pluginId, pluginId), eq(pluginStorage.key, key)));
    },
    listKeys: async (pluginId, prefix) =>
      (
        await db
          .select({ key: pluginStorage.key })
          .from(pluginStorage)
          .where(
            and(
              eq(pluginStorage.pluginId, pluginId),
              like(pluginStorage.key, `${likeLiterally(prefix)}%`),
            ),
          )
          .orderBy(asc(pluginStorage.key))
      ).map((row) => row.key),
    bytesKept: async (pluginId, except) => {
      const [row] = await db
        .select({ bytes: sql<string>`coalesce(sum(${pluginStorage.bytes}), 0)` })
        .from(pluginStorage)
        .where(
          except === undefined
            ? eq(pluginStorage.pluginId, pluginId)
            : and(eq(pluginStorage.pluginId, pluginId), ne(pluginStorage.key, except)),
        );

      return Number(row?.bytes ?? 0);
    },
    readConnection: async (pluginId, profileId, provider) => {
      const [row] = await db
        .select()
        .from(pluginConnection)
        .where(
          and(
            eq(pluginConnection.pluginId, pluginId),
            eq(pluginConnection.profileId, profileId),
            eq(pluginConnection.provider, provider),
          ),
        );

      return row === undefined ? null : connectionFrom(row);
    },
    connectionsOf: async (pluginId) =>
      (
        await db
          .select()
          .from(pluginConnection)
          .where(eq(pluginConnection.pluginId, pluginId))
          .orderBy(asc(pluginConnection.profileId), asc(pluginConnection.provider))
      ).map(connectionFrom),
    saveConnection: async (connection) => {
      const row = {
        ...connection,
        expiresAt: connection.expiresAt === null ? null : new Date(connection.expiresAt),
      };

      await upsert(db, pluginConnection, {
        values: [row],
        target: [pluginConnection.pluginId, pluginConnection.profileId, pluginConnection.provider],
        set: row,
      });
    },
    forgetConnection: async (pluginId, profileId, provider) =>
      countAffected(
        await db
          .delete(pluginConnection)
          .where(
            and(
              eq(pluginConnection.pluginId, pluginId),
              eq(pluginConnection.profileId, profileId),
              eq(pluginConnection.provider, provider),
            ),
          ),
      ) > 0,
    readSecret: async (pluginId, profileId, key) => {
      const [found] = await db
        .select({ value: pluginSecret.value })
        .from(pluginSecret)
        .where(
          and(
            eq(pluginSecret.pluginId, pluginId),
            eq(pluginSecret.profileId, profileId),
            eq(pluginSecret.key, key),
          ),
        )
        .limit(1);

      return found?.value ?? null;
    },
    writeSecret: async (pluginId, profileId, key, sealed) => {
      await upsert(db, pluginSecret, {
        values: [{ pluginId, profileId, key, value: sealed, updatedAt: new Date() }],
        target: [pluginSecret.pluginId, pluginSecret.profileId, pluginSecret.key],
        set: { value: sealed, updatedAt: new Date() },
      });
    },
    forgetSecret: async (pluginId, profileId, key) => {
      await db
        .delete(pluginSecret)
        .where(
          and(
            eq(pluginSecret.pluginId, pluginId),
            eq(pluginSecret.profileId, profileId),
            eq(pluginSecret.key, key),
          ),
        );
    },
    secretKeysOf: async (pluginId, profileId) =>
      (
        await db
          .select({ key: pluginSecret.key })
          .from(pluginSecret)
          .where(and(eq(pluginSecret.pluginId, pluginId), eq(pluginSecret.profileId, profileId)))
          .orderBy(asc(pluginSecret.key))
      ).map((row) => row.key),
    saveCredential: async (credential) => {
      await db.insert(pluginCredential).values({
        ...credential,
        createdAt: new Date(credential.createdAt),
        lastUsedAt: credential.lastUsedAt === null ? null : new Date(credential.lastUsedAt),
      });
    },
    credentialsOf: async (pluginId, profileId) =>
      (
        await db
          .select()
          .from(pluginCredential)
          .where(
            and(eq(pluginCredential.pluginId, pluginId), eq(pluginCredential.profileId, profileId)),
          )
          .orderBy(asc(pluginCredential.createdAt), asc(pluginCredential.id))
      ).map(asCredential),
    credentialCountOf: async (pluginId) => {
      const [counted] = await db
        .select({ total: count() })
        .from(pluginCredential)
        .where(eq(pluginCredential.pluginId, pluginId));

      return counted?.total ?? 0;
    },
    credentialByLogin: async (pluginId, login) => {
      const [found] = await db
        .select()
        .from(pluginCredential)
        .where(and(eq(pluginCredential.pluginId, pluginId), eq(pluginCredential.login, login)))
        .limit(1);

      return found === undefined ? null : asCredential(found);
    },
    credentialBySecret: async (pluginId, secretHash) => {
      const [found] = await db
        .select()
        .from(pluginCredential)
        .where(
          and(eq(pluginCredential.pluginId, pluginId), eq(pluginCredential.secretHash, secretHash)),
        )
        .limit(1);

      return found === undefined ? null : asCredential(found);
    },
    forgetCredential: async (pluginId, profileId, id) =>
      countAffected(
        await db
          .delete(pluginCredential)
          .where(
            and(
              eq(pluginCredential.id, id),
              eq(pluginCredential.pluginId, pluginId),
              eq(pluginCredential.profileId, profileId),
            ),
          ),
      ) > 0,
    touchCredential: async (id, at) => {
      await db
        .update(pluginCredential)
        .set({ lastUsedAt: new Date(at) })
        .where(eq(pluginCredential.id, id));
    },
    rememberProfile: async (pluginId, profileId) => {
      await insertUnlessPresent(db, pluginProfile, {
        values: [{ pluginId, profileId }],
        target: [pluginProfile.pluginId, pluginProfile.profileId],
      });
    },
    chooseHomeRow: async (pluginId, profileId, rowId, isChosen) => {
      if (isChosen) {
        await insertUnlessPresent(db, pluginHomeRow, {
          values: [{ pluginId, profileId, rowId }],
          target: [pluginHomeRow.pluginId, pluginHomeRow.profileId, pluginHomeRow.rowId],
        });

        return;
      }

      await db
        .delete(pluginHomeRow)
        .where(
          and(
            eq(pluginHomeRow.pluginId, pluginId),
            eq(pluginHomeRow.profileId, profileId),
            eq(pluginHomeRow.rowId, rowId),
          ),
        );
    },
    homeRowsOf: async (profileId) =>
      db
        .select({ pluginId: pluginHomeRow.pluginId, rowId: pluginHomeRow.rowId })
        .from(pluginHomeRow)
        .where(eq(pluginHomeRow.profileId, profileId))
        .orderBy(
          asc(pluginHomeRow.chosenAt),
          asc(pluginHomeRow.pluginId),
          asc(pluginHomeRow.rowId),
        ),
    keptFromChild: async (profileId) =>
      (
        await db
          .select({ pluginId: pluginKeptFromChild.pluginId })
          .from(pluginKeptFromChild)
          .where(eq(pluginKeptFromChild.profileId, profileId))
      ).map((row) => row.pluginId),
    keepFromChild: async (pluginId, profileId, isKept) => {
      if (isKept) {
        await insertUnlessPresent(db, pluginKeptFromChild, {
          values: [{ pluginId, profileId }],
          target: [pluginKeptFromChild.pluginId, pluginKeptFromChild.profileId],
        });

        return;
      }

      await db
        .delete(pluginKeptFromChild)
        .where(
          and(
            eq(pluginKeptFromChild.pluginId, pluginId),
            eq(pluginKeptFromChild.profileId, profileId),
          ),
        );
    },
    profilesOf: async (pluginId) => {
      const used = await db
        .select({ profileId: pluginProfile.profileId })
        .from(pluginProfile)
        .where(eq(pluginProfile.pluginId, pluginId));
      const connected = await db
        .select({ profileId: pluginConnection.profileId })
        .from(pluginConnection)
        .where(eq(pluginConnection.pluginId, pluginId));

      return [...new Set([...used, ...connected].map((row) => row.profileId))].sort();
    },
  };
};

export { createDatabasePluginStore };
