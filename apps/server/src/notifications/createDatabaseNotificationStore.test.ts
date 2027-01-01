import type { NotificationStore } from "@ValenceServer/notifications/NotificationStore";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import {
  notification,
  phonePush,
  pushSubscription,
  user,
  viewerProfile,
} from "@ValenceServer/db/Schema";
import { createDatabaseNotificationStore } from "@ValenceServer/notifications/createDatabaseNotificationStore";

const STARTING_POSTGRES_MS = 60_000;

const A_NOTE = {
  event: "media.added",
  title: verbatimMessage("New"),
  body: verbatimMessage("Media added"),
  link: null,
} satisfies Parameters<NotificationStore["notify"]>[1];

/**
 * A database holding two accounts and nothing else.
 *
 * @returns The database.
 */
const aDatabaseWithTwoAccounts = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values([
    { id: "ann", name: "Ann", email: "ann@example.com" },
    { id: "bob", name: "Bob", email: "bob@example.com" },
  ]);

  return db;
};

describe("createDatabaseNotificationStore", () => {
  it(
    "counts only what the account has not read",
    async () => {
      const store = createDatabaseNotificationStore(await aDatabaseWithTwoAccounts());
      const [first] = await store.notify([{ userId: "ann", profileId: null }], A_NOTE);

      await store.notify(
        [
          { userId: "ann", profileId: null },
          { userId: "bob", profileId: null },
        ],
        A_NOTE,
      );

      expect(await store.countUnread({ userId: "ann", profileId: null })).toBe(2);

      await store.markRead({ userId: "ann", profileId: null }, first?.id);

      expect(await store.countUnread({ userId: "ann", profileId: null })).toBe(1);
      expect(await store.countUnread({ userId: "bob", profileId: null })).toBe(1);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "gives every profile on an account its own copy, so one reading or clearing it leaves the rest",
    async () => {
      const db = await aDatabaseWithTwoAccounts();
      const store = createDatabaseNotificationStore(db);
      const dad = { userId: "ann", profileId: "00000000-0000-4000-8000-000000000001" };
      const kid = { userId: "ann", profileId: "00000000-0000-4000-8000-000000000002" };

      await db.insert(viewerProfile).values([
        { id: dad.profileId, userId: "ann", name: "Dad", colour: "#3ac47d", isOwner: true },
        { id: kid.profileId, userId: "ann", name: "Kid", colour: "#3ac47d" },
      ]);
      await store.notify([{ userId: "ann", profileId: null }], A_NOTE);
      await store.notify([{ userId: "ann", profileId: null }], A_NOTE);
      await store.markRead(kid);

      expect(await store.countUnread(kid)).toBe(0);
      expect(await store.countUnread(dad)).toBe(2);

      await store.clear(kid);

      expect(await store.list(kid, 10)).toHaveLength(0);
      expect(await store.list(dad, 10)).toHaveLength(2);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps one preference per account and event, changing it when written again",
    async () => {
      const store = createDatabaseNotificationStore(await aDatabaseWithTwoAccounts());

      await store.writePreference("ann", { event: A_NOTE.event, inApp: true, push: true });
      await store.writePreference("ann", { event: A_NOTE.event, inApp: false, push: true });

      expect(await store.readPreferences("ann")).toStrictEqual([
        { event: A_NOTE.event, inApp: false, push: true },
      ]);
      expect(await store.listWanting(A_NOTE.event, "push")).toContain("ann");
      expect(await store.listWanting(A_NOTE.event, "inApp")).not.toContain("ann");
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "moves a push endpoint to whoever registered it last, keeping one row for it",
    async () => {
      const db = await aDatabaseWithTwoAccounts();
      const store = createDatabaseNotificationStore(db);
      const endpoint = "https://push.example.com/1";

      await store.addPushEndpoint("ann", { endpoint, p256dh: "a", auth: "a" });
      await store.addPushEndpoint("bob", { endpoint, p256dh: "b", auth: "b" });

      expect(await store.listPushEndpoints("ann")).toStrictEqual([]);
      expect(await store.listPushEndpoints("bob")).toStrictEqual([
        { endpoint, p256dh: "b", auth: "b" },
      ]);
      expect(await db.select().from(pushSubscription)).toHaveLength(1);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "moves a phone to whoever signed in on it last, keeping the profile it is signed in as",
    async () => {
      const db = await aDatabaseWithTwoAccounts();
      const store = createDatabaseNotificationStore(db);
      const phone = {
        platform: "apple" as const,
        token: "a".repeat(64),
        environment: "sandbox" as const,
      };

      await store.addPhone({ userId: "ann", profileId: null }, phone);
      await store.addPhone({ userId: "bob", profileId: null }, phone);

      expect(await store.listPhones("ann")).toStrictEqual([]);
      expect(await store.listPhones("bob")).toStrictEqual([{ ...phone, profileId: null }]);
      expect(await db.select().from(phonePush)).toHaveLength(1);

      await store.removePhone("ann", phone.token);

      expect(await store.listPhones("bob")).toHaveLength(1);

      await store.removePhone("bob", phone.token);

      expect(await store.listPhones("bob")).toStrictEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "tells everybody in-app and by push until they choose, and honours either being turned off",
    async () => {
      const store = createDatabaseNotificationStore(await aDatabaseWithTwoAccounts());

      expect((await store.listWanting(A_NOTE.event, "inApp")).sort()).toStrictEqual(["ann", "bob"]);
      expect((await store.listWanting(A_NOTE.event, "push")).sort()).toStrictEqual(["ann", "bob"]);

      await store.writePreference("ann", { event: A_NOTE.event, inApp: true, push: false });
      await store.writePreference("bob", { event: A_NOTE.event, inApp: false, push: true });

      expect(await store.listWanting(A_NOTE.event, "inApp")).toStrictEqual(["ann"]);
      expect(await store.listWanting(A_NOTE.event, "push")).toStrictEqual(["bob"]);
      expect((await store.listWanting("requests.available", "push")).sort()).toStrictEqual([
        "ann",
        "bob",
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "leaves another account’s notice alone, even when it is asked for by its id",
    async () => {
      const store = createDatabaseNotificationStore(await aDatabaseWithTwoAccounts());
      const ann = { userId: "ann", profileId: null };
      const bob = { userId: "bob", profileId: null };
      const [hers] = await store.notify([ann], A_NOTE);

      await store.notify([bob], A_NOTE);
      await store.markRead(bob, hers?.id);
      await store.clear(bob, hers?.id);

      expect(await store.countUnread(ann)).toBe(1);
      expect(await store.countUnread(bob)).toBe(1);

      await store.markRead(bob);
      await store.clear(bob);

      expect(await store.list(bob, 10)).toStrictEqual([]);
      expect(await store.list(ann, 10)).toMatchObject([{ id: hers?.id, readAt: null }]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps a notice meant for one profile from the account’s other profiles",
    async () => {
      const db = await aDatabaseWithTwoAccounts();
      const store = createDatabaseNotificationStore(db);
      const parent = { userId: "ann", profileId: "parent" };
      const child = { userId: "ann", profileId: "child" };

      await db.insert(viewerProfile).values([
        { id: "parent", userId: "ann", name: "Parent", colour: "#3ac47d", isOwner: true },
        { id: "child", userId: "ann", name: "Child", colour: "#3ac47d" },
      ]);

      const [written] = await store.notify([child], A_NOTE);

      for (const other of [parent, { userId: "ann", profileId: null }]) {
        expect(await store.countUnread(other)).toBe(0);
        expect(await store.list(other, 10)).toStrictEqual([]);

        await store.markRead(other);
        await store.markRead(other, written?.id);
        await store.clear(other);
        await store.clear(other, written?.id);
      }

      expect(await store.list(child, 10)).toMatchObject([{ id: written?.id, readAt: null }]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lists the newest notices first, and forgets those older than ninety days",
    async () => {
      const db = await aDatabaseWithTwoAccounts();
      const store = createDatabaseNotificationStore(db);
      const ann = { userId: "ann", profileId: null };
      const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      await db.insert(notification).values([
        { ...A_NOTE, id: "last-week", userId: "ann", createdAt: daysAgo(7) },
        { ...A_NOTE, id: "too-old", userId: "ann", createdAt: daysAgo(91) },
        { ...A_NOTE, id: "yesterday", userId: "ann", createdAt: daysAgo(1) },
        { ...A_NOTE, id: "nearly-too-old", userId: "ann", createdAt: daysAgo(89) },
      ]);

      expect(await store.countUnread(ann)).toBe(3);
      expect((await store.list(ann, 10)).map((one) => one.id)).toStrictEqual([
        "yesterday",
        "last-week",
        "nearly-too-old",
      ]);
      expect((await store.list(ann, 1)).map((one) => one.id)).toStrictEqual(["yesterday"]);
      expect(await db.select().from(notification)).toHaveLength(3);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "forgets a browser only for the account it belongs to",
    async () => {
      const store = createDatabaseNotificationStore(await aDatabaseWithTwoAccounts());
      const browser = { endpoint: "https://push.example.com/1", p256dh: "a", auth: "a" };

      await store.addPushEndpoint("ann", browser);
      await store.removePushEndpoint("bob", browser.endpoint);

      expect(await store.listPushEndpoints("ann")).toStrictEqual([browser]);

      await store.removePushEndpoint("ann", browser.endpoint);

      expect(await store.listPushEndpoints("ann")).toStrictEqual([]);
    },
    STARTING_POSTGRES_MS,
  );
});
