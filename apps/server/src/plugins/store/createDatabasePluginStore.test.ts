import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { PluginManifestSchema } from "@ValenceSDK/manifest/PluginManifestSchema";
import {
  pluginHook,
  pluginPrevious,
  pluginProfile,
  user,
  viewerProfile,
} from "@ValenceServer/db/Schema";
import { createDatabasePluginStore } from "@ValenceServer/plugins/store/createDatabasePluginStore";

const STARTING_POSTGRES_MS = 60_000;

const MANIFEST = PluginManifestSchema.parse({
  manifestVersion: 2,
  id: "store-test",
  name: "Store Test",
  version: "1.0.0",
  apiVersion: "^1.0",
  author: { name: "Tester" },
  description: "Is kept.",
});

const A_RECORD = {
  id: "store-test",
  version: "1.0.0",
  trust: "unsigned" as const,
  manifest: MANIFEST,
  packageBase64: "",
  sha256: "b".repeat(64),
  isEnabled: true,
  settings: {},
  installedBy: null,
};

const A_CONNECTION = {
  pluginId: "store-test",
  profileId: "p1",
  provider: "anilist",
  accessToken: "sealed",
  refreshToken: null,
  expiresAt: null,
  account: null,
};

/**
 * A database holding one account with one profile, for a plugin to be connected to.
 *
 * @returns The database.
 */
const aDatabaseWithAProfile = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "ann", name: "Ann", email: "ann@example.com" });
  await db.insert(viewerProfile).values({ id: "p1", userId: "ann", name: "Ann", colour: "red" });

  return db;
};

describe("createDatabasePluginStore", () => {
  it(
    "saves a plugin twice as one, changing it in place",
    async () => {
      const store = createDatabasePluginStore(await aDatabaseWithAProfile());

      await store.save(A_RECORD);
      await store.save({ ...A_RECORD, version: "1.1.0" });

      expect((await store.list()).map((one) => one.version)).toStrictEqual(["1.1.0"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "says whether a change or a removal found the plugin",
    async () => {
      const store = createDatabasePluginStore(await aDatabaseWithAProfile());

      expect(await store.change("store-test", { isEnabled: false })).toBe(false);
      expect(await store.remove("store-test")).toBe(false);

      await store.save(A_RECORD);

      expect(await store.change("store-test", { isEnabled: false })).toBe(true);
      expect((await store.read("store-test"))?.isEnabled).toBe(false);
      expect(await store.remove("store-test")).toBe(true);
      expect(await store.list()).toStrictEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps one secret per hook, the latest written",
    async () => {
      const db = await aDatabaseWithAProfile();
      const store = createDatabasePluginStore(db);

      await store.save(A_RECORD);
      await store.saveHook("store-test", "inbound", "first");
      await store.saveHook("store-test", "inbound", "second");

      expect(await db.select({ secret: pluginHook.secret }).from(pluginHook)).toStrictEqual([
        { secret: "second" },
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "overwrites a kept value and counts its bytes once",
    async () => {
      const store = createDatabasePluginStore(await aDatabaseWithAProfile());

      await store.save(A_RECORD);
      await store.writeValue("store-test", "count", 1, 10);
      await store.writeValue("store-test", "count", 2, 4);

      expect(await store.readValue("store-test", "count")).toBe(2);
      expect(await store.bytesKept("store-test")).toBe(4);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps one connection per provider, and says whether forgetting it found one",
    async () => {
      const store = createDatabasePluginStore(await aDatabaseWithAProfile());

      await store.save(A_RECORD);
      await store.saveConnection(A_CONNECTION);
      await store.saveConnection({ ...A_CONNECTION, accessToken: "resealed" });

      expect(await store.connectionsOf("store-test")).toMatchObject([{ accessToken: "resealed" }]);
      expect(await store.forgetConnection("store-test", "p1", "anilist")).toBe(true);
      expect(await store.forgetConnection("store-test", "p1", "anilist")).toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps a sealed secret per person, and drops them when the person goes",
    async () => {
      const db = await aDatabaseWithAProfile();
      const store = createDatabasePluginStore(db);

      await store.save(A_RECORD);
      await store.writeSecret("store-test", "p1", "token", "v1.sealed");
      await store.writeSecret("store-test", "p1", "token", "v1.resealed");
      await store.writeSecret("store-test", "p1", "key", "v1.other");

      expect(await store.readSecret("store-test", "p1", "token")).toBe("v1.resealed");
      expect(await store.secretKeysOf("store-test", "p1")).toStrictEqual(["key", "token"]);

      await store.forgetSecret("store-test", "p1", "key");
      expect(await store.secretKeysOf("store-test", "p1")).toStrictEqual(["token"]);

      await db.delete(viewerProfile).where(eq(viewerProfile.id, "p1"));
      expect(await store.readSecret("store-test", "p1", "token")).toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps app passwords by login and by hash, and drops them with the person or the plugin",
    async () => {
      const db = await aDatabaseWithAProfile();
      const store = createDatabasePluginStore(db);
      const credential = {
        id: "00000000-0000-4000-8000-000000000001",
        pluginId: "store-test",
        profileId: "p1",
        login: "ann",
        label: "Phone",
        secretHash: "a".repeat(64),
        sealedSecret: "v1.sealed",
        createdAt: "2026-10-31T10:00:00.000Z",
        lastUsedAt: null,
      };

      await store.save(A_RECORD);
      await store.saveCredential(credential);

      expect(await store.credentialByLogin("store-test", "ann")).toStrictEqual(credential);
      expect(await store.credentialBySecret("store-test", "a".repeat(64))).toStrictEqual(
        credential,
      );
      expect(await store.credentialBySecret("store-test", "b".repeat(64))).toBeNull();
      await expect(store.saveCredential({ ...credential, id: "other" })).rejects.toThrow();

      await store.touchCredential(credential.id, "2026-10-31T11:00:00.000Z");
      expect(await store.credentialsOf("store-test", "p1")).toStrictEqual([
        { ...credential, lastUsedAt: "2026-10-31T11:00:00.000Z" },
      ]);
      expect(await store.forgetCredential("store-test", "someone-else", credential.id)).toBe(false);
      expect(await store.forgetCredential("store-test", "p1", credential.id)).toBe(true);

      await store.saveCredential(credential);
      await db.delete(viewerProfile).where(eq(viewerProfile.id, "p1"));
      expect(await store.credentialByLogin("store-test", "ann")).toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps the home rows a profile chose, once each, until it stops choosing them or the plugin goes",
    async () => {
      const db = await aDatabaseWithAProfile();
      const store = createDatabasePluginStore(db);

      await store.save(A_RECORD);
      await store.chooseHomeRow("store-test", "p1", "hot", true);
      await store.chooseHomeRow("store-test", "p1", "hot", true);
      await store.chooseHomeRow("store-test", "p1", "new", true);

      expect(await store.homeRowsOf("p1")).toEqual([
        { pluginId: "store-test", rowId: "hot" },
        { pluginId: "store-test", rowId: "new" },
      ]);

      await store.chooseHomeRow("store-test", "p1", "hot", false);

      expect(await store.homeRowsOf("p1")).toEqual([{ pluginId: "store-test", rowId: "new" }]);

      await store.remove("store-test");

      expect(await store.homeRowsOf("p1")).toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps which plugins are turned off for a child, until turned on again or removed",
    async () => {
      const store = createDatabasePluginStore(await aDatabaseWithAProfile());

      await store.save(A_RECORD);
      await store.keepFromChild("store-test", "p1", true);
      await store.keepFromChild("store-test", "p1", true);

      expect(await store.keptFromChild("p1")).toEqual(["store-test"]);

      await store.keepFromChild("store-test", "p1", false);

      expect(await store.keptFromChild("p1")).toEqual([]);

      await store.keepFromChild("store-test", "p1", true);
      await store.remove("store-test");

      expect(await store.keptFromChild("p1")).toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "remembers a profile once however often it is seen",
    async () => {
      const db = await aDatabaseWithAProfile();
      const store = createDatabasePluginStore(db);

      await store.save(A_RECORD);
      await store.rememberProfile("store-test", "p1");
      await store.rememberProfile("store-test", "p1");

      expect(await store.profilesOf("store-test")).toStrictEqual(["p1"]);
      expect(await db.select().from(pluginProfile)).toHaveLength(1);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "forgets the version an upgrade replaced, leaving nothing to put back",
    async () => {
      const store = createDatabasePluginStore(await aDatabaseWithAProfile());

      await store.save(A_RECORD);
      await store.keepPrevious("store-test");
      await store.forgetPrevious("store-test");

      expect((await store.read("store-test"))?.previousVersion).toBeNull();
      expect(await store.restorePrevious("store-test")).toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps the version an upgrade replaces, keeping it afresh each time, and puts it back once",
    async () => {
      const store = createDatabasePluginStore(await aDatabaseWithAProfile());

      expect(await store.keepPrevious("store-test")).toBe(false);

      await store.save({ ...A_RECORD, settings: { user: "me" } });
      await store.writeValue("store-test", "count", 1, 1);
      await store.keepPrevious("store-test");
      await store.writeValue("store-test", "count", 2, 1);
      await store.writeValue("store-test", "list:a", ["kept"], 8);

      expect(await store.keepPrevious("store-test")).toBe(true);

      await store.save({ ...A_RECORD, version: "2.0.0", sha256: "c".repeat(64), settings: {} });
      await store.writeValue("store-test", "count", 20, 2);
      await store.forgetValue("store-test", "list:a");
      await store.writeValue("store-test", "only-in-two", true, 4);

      expect(await store.restorePrevious("store-test")).toBe(true);

      const back = await store.read("store-test");

      expect(back?.version).toBe("1.0.0");
      expect(back?.settings).toEqual({ user: "me" });
      expect(await store.readValue("store-test", "count")).toBe(2);
      expect(await store.readValue("store-test", "list:a")).toEqual(["kept"]);
      expect(await store.readValue("store-test", "only-in-two")).toBeNull();
      expect(await store.bytesKept("store-test")).toBe(9);
      expect(await store.restorePrevious("store-test")).toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "puts back a version kept before the earlier version's storage had rows of its own",
    async () => {
      const db = await aDatabaseWithAProfile();
      const store = createDatabasePluginStore(db);

      await store.save({ ...A_RECORD, version: "2.0.0", settings: { user: "now" } });
      await store.writeValue("store-test", "count", 20, 2);
      await db.insert(pluginPrevious).values({
        pluginId: "store-test",
        version: "1.0.0",
        trust: "official",
        manifest: A_RECORD.manifest,
        package: "",
        sha256: "b".repeat(64),
        storage: [{ key: "count", value: 2, bytes: 1 }],
      });

      expect(await store.restorePrevious("store-test")).toBe(true);
      expect((await store.read("store-test"))?.settings).toEqual({ user: "now" });
      expect(await store.readValue("store-test", "count")).toBe(2);
    },
    STARTING_POSTGRES_MS,
  );
});
