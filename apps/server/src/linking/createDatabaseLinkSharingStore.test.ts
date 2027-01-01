import { describe, expect, it } from "vitest";
import { NOTHING_SHARED } from "@ValenceContracts/constants/NOTHING_SHARED";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library } from "@ValenceServer/db/Schema";
import { createDatabaseLinkStore } from "@ValenceServer/linking/createDatabaseLinkStore";
import { createDatabaseLinkSharingStore } from "@ValenceServer/linking/createDatabaseLinkSharingStore";

const STARTING_THE_DATABASE_MS = 60_000;

const AT = new Date("2026-10-02T12:00:00.000Z");

const FILMS = "00000000-0000-4000-8000-0000000000f1";

const ANIME = "00000000-0000-4000-8000-0000000000a1";

/**
 * A database with two libraries and one linked server.
 *
 * @returns The stores, and the linked server's id.
 */
const aLinkedDatabase = async () => {
  const db = await aMigratedDatabase();

  await db.insert(library).values([
    { id: FILMS, name: "Films", kind: "movies", path: "/films" },
    { id: ANIME, name: "Anime", kind: "shows", path: "/anime" },
  ]);

  const links = createDatabaseLinkStore(db);
  const server = await links.addServer({
    name: "Kai’s Valence",
    colour: "#3a8ee8",
    address: "https://kai.example",
    publicKey: { kty: "OKP", crv: "Ed25519", x: "AAAA" },
    fingerprint: "abcd",
    state: "linked",
    theirPairingId: null,
  });

  return { links, store: createDatabaseLinkSharingStore(db), serverId: server.id };
};

describe("createDatabaseLinkSharingStore", () => {
  it(
    "shares nothing at first, then replaces the whole choice of libraries at once",
    async () => {
      const { store, serverId } = await aLinkedDatabase();

      expect(await store.readSharing(serverId)).toEqual(NOTHING_SHARED);

      await store.changeSharing(serverId, { libraryIds: [FILMS, ANIME, FILMS], maximumAge: 12 });

      expect(await store.changeSharing(serverId, { libraryIds: [ANIME] })).toMatchObject({
        libraryIds: [ANIME],
        maximumAge: 12,
      });
      expect(await store.readSharing("00000000-0000-4000-8000-000000000000")).toBeNull();
    },
    STARTING_THE_DATABASE_MS,
  );

  it(
    "keeps people and their record, and forgets both with the server",
    async () => {
      const { links, store, serverId } = await aLinkedDatabase();
      const sam = await store.seePerson(serverId, "p1", "Sam", AT);
      const again = await store.seePerson(serverId, "p1", null, new Date(AT.getTime() + 1000));
      const entry = {
        linkedServerId: serverId,
        remotePersonId: sam.id,
        action: "media",
        mediaId: FILMS,
        mediaTitle: "Arrival",
        outcome: "allowed",
      } as const;

      expect(again).toMatchObject({ id: sam.id, name: "Sam" });
      expect((await store.blockPerson(serverId, sam.id, AT))?.blockedAt).toBe(AT.toISOString());

      await store.record(entry, AT);
      await store.record(entry, new Date(AT.getTime() + 10_000));

      expect(await store.listActivity(serverId, { limit: 10 })).toEqual([
        expect.objectContaining({ personName: "Sam", mediaTitle: "Arrival", count: 2 }),
      ]);

      await links.removeServer(serverId);

      expect(await store.listPeople(serverId)).toEqual([]);
      expect(await store.listActivity(serverId, { limit: 10 })).toEqual([]);
    },
    STARTING_THE_DATABASE_MS,
  );

  it(
    "makes room for no new person past the most a server may bring, but always for one it knows",
    async () => {
      const { store, serverId } = await aLinkedDatabase();

      expect(await store.hasRoomFor(serverId, "p1", 2)).toBe(true);

      await store.seePerson(serverId, "p1", "Sam", AT);
      await store.seePerson(serverId, "p2", "Kai", AT);

      expect(await store.hasRoomFor(serverId, "p3", 2)).toBe(false);
      expect(await store.hasRoomFor(serverId, "p1", 2)).toBe(true);
    },
    STARTING_THE_DATABASE_MS,
  );

  it(
    "forgets the record from before a moment, and says how much it forgot",
    async () => {
      const { store, serverId } = await aLinkedDatabase();
      const entry = {
        linkedServerId: serverId,
        remotePersonId: null,
        action: "media",
        mediaId: FILMS,
        mediaTitle: "Arrival",
        outcome: "allowed",
      } as const;

      await store.record(entry, AT);
      await store.record({ ...entry, mediaTitle: "Dune" }, new Date(AT.getTime() + 86_400_000));

      expect(await store.forgetActivityBefore(new Date(AT.getTime() + 1000))).toBe(1);
      expect(
        (await store.listActivity(serverId, { limit: 10 })).map((one) => one.mediaTitle),
      ).toEqual(["Dune"]);
    },
    STARTING_THE_DATABASE_MS,
  );

  it(
    "names and blocks a person only through the server they came from, and unblocks them again",
    async () => {
      const { links, store, serverId } = await aLinkedDatabase();
      const other = await links.addServer({
        name: "Robin’s Valence",
        colour: "#3a8ee8",
        address: "https://robin.example",
        publicKey: { kty: "OKP", crv: "Ed25519", x: "BBBB" },
        fingerprint: "efgh",
        state: "linked",
        theirPairingId: null,
      });
      const sam = await store.seePerson(serverId, "p1", "Sam", AT);

      expect(await store.pseudonymOf(serverId, sam.id)).toBe("p1");
      expect(await store.pseudonymOf(other.id, sam.id)).toBeNull();
      expect(await store.blockPerson(other.id, sam.id, AT)).toBeNull();
      expect((await store.listPeople(serverId))[0]?.blockedAt).toBeNull();

      await store.blockPerson(serverId, sam.id, AT);

      expect((await store.listPeople(serverId))[0]?.blockedAt).toBe(AT.toISOString());
      expect((await store.blockPerson(serverId, sam.id, null))?.blockedAt).toBeNull();
    },
    STARTING_THE_DATABASE_MS,
  );
});
