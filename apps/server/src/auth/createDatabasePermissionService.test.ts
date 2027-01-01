import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { rolePermission, user, userPermissionOverride } from "@ValenceServer/db/Schema";
import { createDatabasePermissionService } from "@ValenceServer/auth/createDatabasePermissionService";

const STARTING_POSTGRES_MS = 60_000;

/**
 * A permission service over a fresh database holding one account.
 *
 * @returns The service, and the database under it.
 */
const aService = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "ada", name: "Ada", email: "ada@example.com" });

  return { db, service: createDatabasePermissionService(db) };
};

describe("createDatabasePermissionService", () => {
  it(
    "says whether there was a role to delete",
    async () => {
      const { service } = await aService();
      const made = await service.createRole({
        name: "Friends",
        position: 1,
        color: null,
        permissions: [],
      });

      await expect(service.deleteRole(made.id)).resolves.toBe(true);
      await expect(service.deleteRole(made.id)).resolves.toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "gives a role once however often it is given",
    async () => {
      const { service } = await aService();
      const made = await service.createRole({
        name: "Friends",
        position: 1,
        color: null,
        permissions: [],
      });

      await service.assignRole("ada", made.id);
      await service.assignRole("ada", made.id);

      await expect(service.rolesFor("ada")).resolves.toHaveLength(1);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps the last word on a permission set for somebody",
    async () => {
      const { service } = await aService();

      await service.setOverride("ada", { permission: "media.delete", effect: "allow" });
      await service.setOverride("ada", { permission: "media.delete", effect: "deny" });

      await expect(service.overridesFor("ada")).resolves.toEqual([
        { permission: "media.delete", effect: "deny" },
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps a denial where a retired name and its successor both have an override",
    async () => {
      const { db, service } = await aService();

      await db.insert(userPermissionOverride).values([
        { userId: "ada", permission: "account.manage", effect: "allow" },
        { userId: "ada", permission: "account.ban", effect: "deny" },
        { userId: "ada", permission: "account.security", effect: "allow" },
      ]);

      await expect(service.overridesFor("ada")).resolves.toEqual([
        { permission: "account.manage", effect: "deny" },
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "replaces an override stored under a retired name when one is set under its successor",
    async () => {
      const { db, service } = await aService();

      await db
        .insert(userPermissionOverride)
        .values({ userId: "ada", permission: "server.logs", effect: "deny" });
      await service.setOverride("ada", { permission: "server.monitor", effect: "allow" });

      await expect(service.overridesFor("ada")).resolves.toEqual([
        { permission: "server.monitor", effect: "allow" },
      ]);
      expect((await db.select().from(userPermissionOverride)).map((row) => row.permission)).toEqual(
        ["server.monitor"],
      );
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "clears an override stored under a retired name along with its successor’s",
    async () => {
      const { db, service } = await aService();

      await db.insert(userPermissionOverride).values([
        { userId: "ada", permission: "media.override", effect: "allow" },
        { userId: "ada", permission: "media.hide", effect: "deny" },
      ]);
      await service.clearOverride("ada", "media.override");

      await expect(service.overridesFor("ada")).resolves.toEqual([]);
      expect(await db.select().from(userPermissionOverride)).toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "gives a role a permission once however often it is listed",
    async () => {
      const { service } = await aService();
      const made = await service.createRole({
        name: "Friends",
        position: 1,
        color: null,
        permissions: ["jobs.run", "jobs.run"],
      });

      expect((await service.listRoles()).find((one) => one.id === made.id)?.permissions).toEqual([
        "jobs.run",
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "reads a role’s retired permission as its successor, once",
    async () => {
      const { db, service } = await aService();
      const made = await service.createRole({
        name: "Friends",
        position: 1,
        color: null,
        permissions: ["jobs.run"],
      });

      await db.insert(rolePermission).values({ roleId: made.id, permission: "jobs.schedule" });

      expect((await service.listRoles()).find((one) => one.id === made.id)?.permissions).toEqual([
        "jobs.run",
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "moves roles to the places it is given",
    async () => {
      const { service } = await aService();
      const lower = await service.createRole({
        name: "Lower",
        position: 1,
        color: null,
        permissions: [],
      });
      const higher = await service.createRole({
        name: "Higher",
        position: 2,
        color: null,
        permissions: [],
      });

      await service.rankRoles(
        new Map([
          [lower.id, 4],
          [higher.id, 3],
        ]),
      );

      expect(
        (await service.listRoles())
          .filter((one) => one.id === lower.id || one.id === higher.id)
          .map((one) => [one.name, one.position]),
      ).toEqual([
        ["Lower", 4],
        ["Higher", 3],
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lists roles sharing a place by name",
    async () => {
      const { service } = await aService();

      for (const name of ["Zebra", "Aardvark", "Mongoose"]) {
        await service.createRole({ name, position: 7, color: null, permissions: [] });
      }

      expect(
        (await service.listRoles()).filter((one) => one.position === 7).map((one) => one.name),
      ).toEqual(["Aardvark", "Mongoose", "Zebra"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "adds up every role somebody holds, and follows each role as it changes, is taken away or goes",
    async () => {
      const { service } = await aService();
      const plain = { position: 1, color: null };
      const friends = await service.createRole({
        ...plain,
        name: "Friends",
        permissions: ["download.media"],
      });
      const helpers = await service.createRole({
        ...plain,
        name: "Helpers",
        permissions: ["jobs.run"],
      });

      expect([...(await service.resolve("ada"))]).toEqual([]);

      await service.assignRole("ada", friends.id);
      await service.assignRole("ada", helpers.id);

      expect([...(await service.resolve("ada"))].sort()).toEqual(["download.media", "jobs.run"]);

      await service.updateRole(friends.id, { permissions: ["media.override"] });

      expect([...(await service.resolve("ada"))].sort()).toEqual(["jobs.run", "media.override"]);

      await service.deleteRole(helpers.id);

      expect([...(await service.resolve("ada"))]).toEqual(["media.override"]);

      await service.removeRole("ada", friends.id);

      expect([...(await service.resolve("ada"))]).toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lets what is set for somebody beat their role, until it is cleared",
    async () => {
      const { service } = await aService();
      const made = await service.createRole({
        name: "Friends",
        position: 1,
        color: null,
        permissions: ["download.media", "jobs.run"],
      });

      await service.assignRole("ada", made.id);
      await service.setOverride("ada", { permission: "jobs.run", effect: "deny" });
      await service.setOverride("ada", { permission: "media.delete", effect: "allow" });

      expect([...(await service.resolve("ada"))].sort()).toEqual([
        "download.media",
        "media.delete",
      ]);

      await service.clearOverride("ada", "jobs.run");
      await service.clearOverride("ada", "media.delete");

      expect([...(await service.resolve("ada"))].sort()).toEqual(["download.media", "jobs.run"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "counts each administrator once, by role or by name, and nobody denied it",
    async () => {
      const { db, service } = await aService();
      const made = await service.createRole({
        name: "Owners",
        position: 1,
        color: null,
        permissions: ["administrator"],
      });

      await db.insert(user).values([
        { id: "grace", name: "Grace", email: "grace@example.com" },
        { id: "alan", name: "Alan", email: "alan@example.com" },
        { id: "joan", name: "Joan", email: "joan@example.com" },
      ]);

      await expect(service.countAdministrators()).resolves.toBe(0);

      await service.assignRole("ada", made.id);
      await service.setOverride("ada", { permission: "administrator", effect: "allow" });
      await service.setOverride("grace", { permission: "administrator", effect: "allow" });
      await service.assignRole("alan", made.id);
      await service.setOverride("alan", { permission: "administrator", effect: "deny" });
      await service.setOverride("joan", { permission: "jobs.run", effect: "allow" });

      await expect(service.countAdministrators()).resolves.toBe(2);
    },
    STARTING_POSTGRES_MS,
  );
});
