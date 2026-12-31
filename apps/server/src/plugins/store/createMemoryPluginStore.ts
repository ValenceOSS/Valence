import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type {
  ConnectionRecord,
  CredentialRecord,
  InstalledRecord,
  PluginStore,
} from "@ValenceServer/plugins/store/PluginStore";

/**
 * Plugins held in memory, for tests and for a server built without a database: the same rules as
 * the database, including that uninstalling a plugin forgets what it kept and who connected to it.
 *
 * @param now - The clock, for the times a record keeps.
 * @returns The store.
 */
const createMemoryPluginStore = (now: () => Date = () => new Date()): PluginStore => {
  const installed = new Map<string, InstalledRecord>();
  const values = new Map<string, Map<string, { value: JsonValue; bytes: number }>>();
  const connections = new Map<string, ConnectionRecord>();
  const secrets = new Map<string, Map<string, string>>();
  const keptFromChildren = new Map<string, Set<string>>();
  const homeRows = new Map<string, { profileId: string; rowId: string }[]>();
  const profiles = new Map<string, Set<string>>();
  const credentials = new Map<string, CredentialRecord>();
  const hooks = new Map<string, Map<string, string>>();
  const previous = new Map<
    string,
    { record: InstalledRecord; values: Map<string, { value: JsonValue; bytes: number }> }
  >();

  const withPrevious = (record: InstalledRecord): InstalledRecord => ({
    ...record,
    previousVersion: previous.get(record.id)?.record.version ?? null,
  });

  const connectionKey = (pluginId: string, profileId: string, provider: string): string =>
    JSON.stringify([pluginId, profileId, provider]);

  const kept = (pluginId: string): Map<string, { value: JsonValue; bytes: number }> => {
    const found = values.get(pluginId) ?? new Map<string, { value: JsonValue; bytes: number }>();

    values.set(pluginId, found);

    return found;
  };

  return {
    list: () =>
      Promise.resolve(
        [...installed.values()].sort((a, b) => a.id.localeCompare(b.id)).map(withPrevious),
      ),
    read: (id) => {
      const found = installed.get(id);

      return Promise.resolve(found === undefined ? null : withPrevious(found));
    },
    save: (record) => {
      const was = installed.get(record.id);
      const at = now().toISOString();

      installed.set(record.id, {
        ...record,
        installedAt: was?.installedAt ?? at,
        updatedAt: at,
        problem: null,
        previousVersion: null,
      });

      return Promise.resolve();
    },
    readHooks: (pluginId) => Promise.resolve(Object.fromEntries(hooks.get(pluginId) ?? [])),
    saveHook: (pluginId, hookId, secret) => {
      hooks.set(pluginId, new Map([...(hooks.get(pluginId) ?? []), [hookId, secret]]));

      return Promise.resolve();
    },
    forgetHooksExcept: (pluginId, keep) => {
      hooks.set(
        pluginId,
        new Map([...(hooks.get(pluginId) ?? [])].filter(([hookId]) => keep.includes(hookId))),
      );

      return Promise.resolve();
    },
    forgetPrevious: (id) => {
      previous.delete(id);

      return Promise.resolve();
    },
    keepPrevious: (id) => {
      const was = installed.get(id);

      if (was === undefined) {
        return Promise.resolve(false);
      }

      previous.set(id, { record: was, values: new Map(kept(id)) });

      return Promise.resolve(true);
    },
    restorePrevious: (id) => {
      const earlier = previous.get(id);
      const current = installed.get(id);

      if (earlier === undefined || current === undefined) {
        return Promise.resolve(false);
      }

      installed.set(id, {
        ...current,
        version: earlier.record.version,
        trust: earlier.record.trust,
        manifest: earlier.record.manifest,
        packageBase64: earlier.record.packageBase64,
        sha256: earlier.record.sha256,
        settings: earlier.record.settings,
        updatedAt: now().toISOString(),
        problem: null,
      });
      values.set(id, new Map(earlier.values));
      previous.delete(id);

      return Promise.resolve(true);
    },
    change: (id, changes) => {
      const was = installed.get(id);

      if (was === undefined) {
        return Promise.resolve(false);
      }

      installed.set(id, { ...was, ...changes, updatedAt: now().toISOString() });

      return Promise.resolve(true);
    },
    remove: (id) => {
      const had = installed.delete(id);

      values.delete(id);
      previous.delete(id);
      hooks.delete(id);
      profiles.delete(id);
      homeRows.delete(id);
      keptFromChildren.delete(id);

      for (const [key, credential] of credentials) {
        if (credential.pluginId === id) {
          credentials.delete(key);
        }
      }

      for (const [key, connection] of connections) {
        if (connection.pluginId === id) {
          connections.delete(key);
        }
      }

      for (const key of secrets.keys()) {
        if (key.startsWith(JSON.stringify([id]).slice(0, -1))) {
          secrets.delete(key);
        }
      }

      return Promise.resolve(had);
    },
    readValue: (pluginId, key) => Promise.resolve(kept(pluginId).get(key)?.value ?? null),
    writeValue: (pluginId, key, value, bytes) => {
      kept(pluginId).set(key, { value, bytes });

      return Promise.resolve();
    },
    forgetValue: (pluginId, key) => {
      kept(pluginId).delete(key);

      return Promise.resolve();
    },
    listKeys: (pluginId, prefix) =>
      Promise.resolve([...kept(pluginId).keys()].filter((key) => key.startsWith(prefix)).sort()),
    bytesKept: (pluginId, except) =>
      Promise.resolve(
        [...kept(pluginId)].reduce(
          (sum, [key, entry]) => (key === except ? sum : sum + entry.bytes),
          0,
        ),
      ),
    readConnection: (pluginId, profileId, provider) =>
      Promise.resolve(connections.get(connectionKey(pluginId, profileId, provider)) ?? null),
    connectionsOf: (pluginId) =>
      Promise.resolve(
        [...connections.values()].filter((connection) => connection.pluginId === pluginId),
      ),
    saveConnection: (connection) => {
      connections.set(
        connectionKey(connection.pluginId, connection.profileId, connection.provider),
        connection,
      );

      return Promise.resolve();
    },
    forgetConnection: (pluginId, profileId, provider) =>
      Promise.resolve(connections.delete(connectionKey(pluginId, profileId, provider))),
    readSecret: (pluginId, profileId, key) =>
      Promise.resolve(secrets.get(JSON.stringify([pluginId, profileId]))?.get(key) ?? null),
    writeSecret: (pluginId, profileId, key, sealed) => {
      const owner = JSON.stringify([pluginId, profileId]);
      const kept = secrets.get(owner) ?? new Map<string, string>();

      kept.set(key, sealed);
      secrets.set(owner, kept);

      return Promise.resolve();
    },
    forgetSecret: (pluginId, profileId, key) => {
      secrets.get(JSON.stringify([pluginId, profileId]))?.delete(key);

      return Promise.resolve();
    },
    secretKeysOf: (pluginId, profileId) =>
      Promise.resolve(
        [...(secrets.get(JSON.stringify([pluginId, profileId]))?.keys() ?? [])].sort(),
      ),
    chooseHomeRow: (pluginId, profileId, rowId, isChosen) => {
      const chosen = homeRows.get(pluginId) ?? [];
      const others = chosen.filter((each) => each.profileId !== profileId || each.rowId !== rowId);

      homeRows.set(pluginId, isChosen ? [...others, { profileId, rowId }] : others);

      return Promise.resolve();
    },
    manifests: () =>
      Promise.resolve(
        [...installed.values()]
          .map(({ id, isEnabled, manifest }) => ({ id, isEnabled, manifest }))
          .sort((left, right) => left.id.localeCompare(right.id)),
      ),
    homeRowsOf: (profileId) =>
      Promise.resolve(
        [...homeRows].flatMap(([pluginId, chosen]) =>
          chosen.flatMap((each) =>
            each.profileId === profileId ? [{ pluginId, rowId: each.rowId }] : [],
          ),
        ),
      ),
    keptFromChild: (profileId) =>
      Promise.resolve(
        [...keptFromChildren].flatMap(([pluginId, kept]) =>
          kept.has(profileId) ? [pluginId] : [],
        ),
      ),
    keepFromChild: (pluginId, profileId, isKept) => {
      const kept = keptFromChildren.get(pluginId) ?? new Set<string>();

      if (isKept) {
        kept.add(profileId);
      } else {
        kept.delete(profileId);
      }

      keptFromChildren.set(pluginId, kept);

      return Promise.resolve();
    },
    rememberProfile: (pluginId, profileId) => {
      const known = profiles.get(pluginId) ?? new Set<string>();

      known.add(profileId);
      profiles.set(pluginId, known);

      return Promise.resolve();
    },
    saveCredential: (credential) => {
      const taken = [...credentials.values()].some(
        (each) =>
          (each.pluginId === credential.pluginId && each.login === credential.login) ||
          each.secretHash === credential.secretHash,
      );

      if (taken) {
        return Promise.reject(new Error("That credential is already kept."));
      }

      credentials.set(credential.id, { ...credential });

      return Promise.resolve();
    },
    credentialsOf: (pluginId, profileId) =>
      Promise.resolve(
        [...credentials.values()]
          .filter((each) => each.pluginId === pluginId && each.profileId === profileId)
          .map((each) => ({ ...each })),
      ),
    credentialCountOf: (pluginId) =>
      Promise.resolve(
        [...credentials.values()].filter((each) => each.pluginId === pluginId).length,
      ),
    credentialByLogin: (pluginId, login) => {
      const found = [...credentials.values()].find(
        (each) => each.pluginId === pluginId && each.login === login,
      );

      return Promise.resolve(found === undefined ? null : { ...found });
    },
    credentialBySecret: (pluginId, secretHash) => {
      const found = [...credentials.values()].find(
        (each) => each.pluginId === pluginId && each.secretHash === secretHash,
      );

      return Promise.resolve(found === undefined ? null : { ...found });
    },
    forgetCredential: (pluginId, profileId, id) => {
      const found = credentials.get(id);

      if (found === undefined || found.pluginId !== pluginId || found.profileId !== profileId) {
        return Promise.resolve(false);
      }

      credentials.delete(id);

      return Promise.resolve(true);
    },
    touchCredential: (id, at) => {
      const found = credentials.get(id);

      if (found !== undefined) {
        credentials.set(id, { ...found, lastUsedAt: at });
      }

      return Promise.resolve();
    },
    profilesOf: (pluginId) => {
      const known = new Set(profiles.get(pluginId) ?? []);

      for (const connection of connections.values()) {
        if (connection.pluginId === pluginId) {
          known.add(connection.profileId);
        }
      }

      return Promise.resolve([...known].sort());
    },
  };
};

export { createMemoryPluginStore };
