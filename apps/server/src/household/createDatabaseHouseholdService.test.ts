import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { user, userProfile } from "@ValenceServer/db/Schema";
import { createDatabaseHouseholdService } from "@ValenceServer/household/createDatabaseHouseholdService";
import { HOUSEHOLD_LIMITS } from "@ValenceServer/household/HouseholdPicture";

const STARTING_POSTGRES_MS = 60_000;

/**
 * A household service over a fresh database holding one account with a household row.
 *
 * @returns The service.
 */
const aService = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "ada", name: "Ada", email: "ada@example.com" });
  await db.insert(userProfile).values({ userId: "ada" });

  return createDatabaseHouseholdService(db, "/nowhere");
};

describe("createDatabaseHouseholdService", () => {
  it(
    "finds an account by the id it is known by on the way in, and that id by the account",
    async () => {
      const db = await aMigratedDatabase();

      await db.insert(user).values({ id: "ada", name: "Ada", email: "ada@example.com" });
      await db
        .insert(userProfile)
        .values({ userId: "ada", wayInId: "8d0c2f3e-6f5b-4c0e-9a51-3f1e2d4c5b6a" });

      const service = createDatabaseHouseholdService(db, "/nowhere");

      await expect(service.wayInOf("ada")).resolves.toBe("8d0c2f3e-6f5b-4c0e-9a51-3f1e2d4c5b6a");
      await expect(service.accountOfWayIn("8d0c2f3e-6f5b-4c0e-9a51-3f1e2d4c5b6a")).resolves.toBe(
        "ada",
      );
      await expect(service.accountOfWayIn("nobody")).resolves.toBeNull();
      await expect(service.wayInOf("nobody")).resolves.toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "changes a household that is there, and says so",
    async () => {
      const service = await aService();

      await expect(service.change("ada", { name: "The Lovelaces" })).resolves.toBe(true);
      await expect(service.read("ada")).resolves.toMatchObject({ name: "The Lovelaces" });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "holds nothing of its own until something is chosen, and lets go of what was",
    async () => {
      const service = await aService();

      await expect(service.read("ada")).resolves.toMatchObject({
        name: null,
        colour: null,
        avatar: null,
      });

      await service.change("ada", {
        name: "The Lovelaces",
        colour: "#3ac47d",
        avatar: { kind: "drawn", style: "bottts", seed: "ada" },
      });

      await expect(service.read("ada")).resolves.toMatchObject({
        name: "The Lovelaces",
        colour: "#3ac47d",
        avatar: { kind: "drawn", seed: "ada" },
      });

      await service.change("ada", { name: null, colour: null, avatar: null });

      await expect(service.read("ada")).resolves.toMatchObject({
        name: null,
        colour: null,
        avatar: null,
      });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps a drawn face on its colour, and draws it there",
    async () => {
      const service = await aService();

      await service.change("ada", {
        colour: "#3ac47d",
        avatar: { kind: "drawn", style: "bottts", seed: "ada", isOnColour: true },
      });

      await expect(service.read("ada")).resolves.toMatchObject({
        avatar: { kind: "drawn", seed: "ada", isOnColour: true },
      });

      const drawn = await service.readAvatar("ada");

      expect(new TextDecoder().decode(drawn?.body)).toContain("3ac47d");

      await service.change("ada", { avatar: { kind: "drawn", style: "bottts", seed: "ada" } });

      await expect(service.read("ada")).resolves.not.toMatchObject({
        avatar: { isOnColour: true },
      });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "says nothing changed for a household that is not there",
    async () => {
      const service = await aService();

      await expect(service.change("nobody", { name: "Nobody" })).resolves.toBe(false);
      await expect(service.finishOnboarding("nobody")).resolves.toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "marks a household onboarded",
    async () => {
      const service = await aService();

      await expect(service.finishOnboarding("ada")).resolves.toBe(true);
      await expect(service.isOnboarded("ada")).resolves.toBe(true);
    },
    STARTING_POSTGRES_MS,
  );
  it(
    "keeps an account’s uploaded picture as it came, and keeps and frames it where it is placed",
    async () => {
      const db = await aMigratedDatabase();
      const directory = await mkdtemp(join(tmpdir(), "valence-households-"));

      await db.insert(user).values({ id: "ada", name: "Ada", email: "ada@example.com" });
      await db.insert(userProfile).values({ userId: "ada" });

      const service = createDatabaseHouseholdService(db, directory);
      const upload = new Uint8Array(
        await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#3a8ee8" } })
          .jpeg()
          .toBuffer(),
      );

      await expect(
        service.savePhoto("ada", { body: upload, contentType: "image/jpeg" }),
      ).resolves.toBeNull();
      expect(await readdir(join(directory, "originals"))).toEqual(["household-ada.jpg"]);

      const shown = await service.readAvatar("ada");

      expect(shown?.contentType).toBe("image/webp");
      expect((await sharp(shown?.body).metadata()).width).toBe(1024);

      await service.change("ada", {
        avatar: {
          kind: "photo",
          isVideo: false,
          frame: { zoom: 4, x: 0, y: 0 },
          hasFramedPicture: false,
        },
      });

      const framed = await sharp((await service.readAvatar("ada", true))?.body).metadata();

      expect([framed.width, framed.height]).toEqual([500, 500]);

      await service.savePhoto(
        "ada",
        { body: upload, contentType: "image/jpeg" },
        { zoom: 2, x: 1, y: 0 },
      );

      expect((await service.read("ada")).avatar).toMatchObject({ frame: { zoom: 2, x: 1, y: 0 } });
      expect((await sharp((await service.readAvatar("ada", true))?.body).metadata()).width).toBe(
        512,
      );

      await service.change("ada", {
        avatar: {
          kind: "photo",
          isVideo: false,
          frame: { zoom: 4, x: 0, y: 0 },
          hasFramedPicture: false,
        },
      });
      expect((await service.read("ada")).avatar).toEqual({
        kind: "photo",
        isVideo: false,
        frame: { zoom: 4, x: 0, y: 0 },
        hasFramedPicture: true,
      });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "refuses what is no picture, or one too big, and keeps the household as it was",
    async () => {
      const service = await aService();
      const tooWide = new Uint8Array(
        await sharp({
          create: {
            width: HOUSEHOLD_LIMITS.mostPixelsAnEdge + 1,
            height: 8,
            channels: 3,
            background: "#3a8ee8",
          },
        })
          .png()
          .toBuffer(),
      );

      await expect(
        service.savePhoto("ada", { body: tooWide, contentType: "video/webm" }),
      ).resolves.toBe("notAPicture");
      await expect(
        service.savePhoto("ada", {
          body: new TextEncoder().encode("not a picture"),
          contentType: "image/png",
        }),
      ).resolves.toBe("unreadable");
      await expect(
        service.savePhoto("ada", {
          body: new Uint8Array(HOUSEHOLD_LIMITS.mostBytes + 1),
          contentType: "image/png",
        }),
      ).resolves.toBe("tooLarge");
      await expect(
        service.savePhoto("ada", { body: tooWide, contentType: "image/png" }),
      ).resolves.toBe("tooDetailed");
      await expect(service.read("ada")).resolves.toMatchObject({ avatar: null });
    },
    STARTING_POSTGRES_MS,
  );
});
