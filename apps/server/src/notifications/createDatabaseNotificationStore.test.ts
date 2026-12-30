import type { NotificationStore } from "./NotificationStore";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "#dialect/aMigratedDatabase";
import { phonePush, pushSubscription, user, viewerProfile } from "#dialect/Schema";
import { createDatabaseNotificationStore } from "./createDatabaseNotificationStore";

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
});
