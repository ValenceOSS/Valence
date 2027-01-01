import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { user, userProfile, viewerProfile } from "@ValenceServer/db/Schema";
import { eq } from "drizzle-orm";
import { PROFILE_COLOURS } from "@ValenceContracts/schemas/ViewerProfile";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { MOST_PROFILES } from "@ValenceContracts/constants/MOST_PROFILES";
import { createDatabaseProfileService } from "@ValenceServer/profiles/createDatabaseProfileService";
import { MOST_BYTES, MOST_PIXELS_AN_EDGE } from "@ValenceServer/profiles/whatIsWrongWithThePicture";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const STARTING_POSTGRES_MS = 60_000;

const COLOUR = PROFILE_COLOURS[0];

/**
 * A profile service over a fresh database holding two accounts.
 *
 * @returns The service.
 */
const aService = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values([
    { id: "ada", name: "Ada", email: "ada@example.com" },
    { id: "grace", name: "Grace", email: "grace@example.com" },
  ]);

  return createDatabaseProfileService(db, "/nowhere");
};

describe("createDatabaseProfileService", () => {
  it(
    "keeps how somebody wants to look on Discord, and starts everybody from the defaults",
    async () => {
      const service = await aService();
      const made = await service.create("ada", { name: "Ada", colour: COLOUR });

      expect(made.discordPresence).toEqual(DEFAULT_DISCORD_PRESENCE);

      const chosen = {
        ...DEFAULT_DISCORD_PRESENCE,
        statusShows: "title" as const,
        logo: "dark" as const,
      };

      await service.rename("ada", made.id, {
        name: "Ada",
        colour: COLOUR,
        discordPresence: chosen,
      });

      const [kept] = await service.list("ada");

      expect(kept?.discordPresence).toEqual(chosen);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "starts everybody watching intros, and keeps somebody choosing to skip them",
    async () => {
      const service = await aService();
      const made = await service.create("ada", { name: "Ada", colour: COLOUR });

      expect(made.skipsIntros).toBe(false);

      await service.rename("ada", made.id, { name: "Ada", colour: COLOUR, skipsIntros: true });

      const [kept] = await service.list("ada");

      expect(kept?.skipsIntros).toBe(true);

      await service.rename("ada", made.id, { name: "Countess", colour: COLOUR });

      const [renamed] = await service.list("ada");

      expect(renamed?.skipsIntros).toBe(true);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "renames a profile of one’s own, and not somebody else’s",
    async () => {
      const service = await aService();
      const made = await service.create("ada", { name: "Ada", colour: COLOUR });

      await expect(
        service.rename("ada", made.id, { name: "Countess", colour: COLOUR }),
      ).resolves.toBe(true);
      await expect(
        service.rename("grace", made.id, { name: "Grace", colour: COLOUR }),
      ).resolves.toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "removes a profile once, and never the last one left",
    async () => {
      const service = await aService();
      const first = await service.create("ada", { name: "Ada", colour: COLOUR });
      const second = await service.create("ada", { name: "Byron", colour: COLOUR });

      await expect(service.remove("ada", second.id)).resolves.toBe(true);
      await expect(service.remove("ada", second.id)).resolves.toBe(false);
      await expect(service.remove("ada", first.id)).resolves.toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "moves a profile that is there to another account",
    async () => {
      const service = await aService();
      const made = await service.create("ada", { name: "Ada", colour: COLOUR });

      await expect(service.moveTo(made.id, "grace")).resolves.toBe(true);
      await expect(service.accountOf(made.id)).resolves.toBe("grace");
      await expect(service.moveTo("missing", "grace")).resolves.toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "makes the account’s first profile its owner, and nobody added after",
    async () => {
      const service = await aService();
      const first = await service.ensureDefault("ada", "Ada");
      const second = await service.create("ada", { name: "Byron", colour: COLOUR });

      expect(first.isOwner).toBe(true);
      expect(second.isOwner).toBe(false);
      await expect(service.list("ada")).resolves.toMatchObject([
        { id: first.id, isOwner: true, hasPin: false, mayRequest: true },
        { id: second.id, isOwner: false, hasPin: false, mayRequest: true },
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "makes one owner where the first requests of a new account all ask for one at once",
    async () => {
      const service = await aService();

      const made = await Promise.all(
        Array.from({ length: 6 }, () => service.ensureDefault("ada", "Ada")),
      );
      const everyone = await service.list("ada");

      expect(everyone).toHaveLength(1);
      expect(everyone[0]?.isOwner).toBe(true);
      expect(new Set(made.map((profile) => profile.id))).toEqual(new Set([everyone[0]?.id]));
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "refuses a second owner on one account, however it is written",
    async () => {
      const db = await aMigratedDatabase();

      await db.insert(user).values({ id: "ada", name: "Ada", email: "ada@example.com" });

      const service = createDatabaseProfileService(db, "/nowhere");
      const owner = await service.ensureDefault("ada", "Ada");

      await expect(
        db
          .insert(viewerProfile)
          .values({ id: "another", userId: "ada", name: "Ada", colour: COLOUR, isOwner: true }),
      ).rejects.toThrow();
      await expect(service.ensureDefault("ada", "Ada")).resolves.toMatchObject({ id: owner.id });
      await expect(service.list("ada")).resolves.toHaveLength(1);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "never removes the owner, even with others on the account",
    async () => {
      const service = await aService();
      const owner = await service.ensureDefault("ada", "Ada");

      await service.create("ada", { name: "Byron", colour: COLOUR });

      await expect(service.remove("ada", owner.id)).resolves.toBe(false);
      await expect(service.list("ada")).resolves.toHaveLength(2);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "says where a profile stands, and nothing for one that is not there",
    async () => {
      const service = await aService();

      await service.ensureDefault("ada", "Ada");

      const made = await service.create("ada", { name: "Byron", colour: COLOUR });

      await expect(service.standingOf(made.id)).resolves.toEqual({
        id: made.id,
        userId: "ada",
        name: "Byron",
        isOwner: false,
        ...NO_PROFILE_CONTROLS,
        pinHash: null,
        pinFailures: 0,
        pinLockedUntil: null,
        isScreenTimed: false,
      });
      await expect(service.standingOf("missing")).resolves.toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "counts tries at a PIN made at once one by one, and refuses them once it is locked",
    async () => {
      const service = await aService();
      const made = await service.ensureDefault("ada", "Ada");
      const at = new Date("2026-10-15T12:00:00.000Z");
      const until = new Date("2026-10-15T12:01:00.000Z");

      const tries = await Promise.all(
        Array.from({ length: 8 }, () =>
          service.claimAPinTry(made.id, at, (failures) => (failures === 5 ? until : null)),
        ),
      );

      expect(tries.filter((one) => one?.kind === "counted")).toHaveLength(5);
      expect(tries.filter((one) => one?.kind === "locked")).toHaveLength(3);
      await expect(service.standingOf(made.id)).resolves.toMatchObject({
        pinFailures: 5,
        pinLockedUntil: until,
        isScreenTimed: false,
      });
      await expect(service.claimAPinTry("nobody", at, () => null)).resolves.toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps a PIN, starts the count of wrong tries again with it, and takes it away",
    async () => {
      const service = await aService();
      const made = await service.ensureDefault("ada", "Ada");
      const until = new Date("2026-10-15T12:01:00.000Z");

      await service.setPinTries(made.id, 5, until);

      await expect(service.standingOf(made.id)).resolves.toMatchObject({
        pinFailures: 5,
        pinLockedUntil: until,
        isScreenTimed: false,
      });

      await service.setPin(made.id, "scrypt$salt$hash");

      await expect(service.standingOf(made.id)).resolves.toMatchObject({
        pinHash: "scrypt$salt$hash",
        pinFailures: 0,
        pinLockedUntil: null,
        isScreenTimed: false,
      });
      await expect(service.list("ada")).resolves.toMatchObject([{ hasPin: true }]);

      await service.setPin(made.id, null);

      await expect(service.list("ada")).resolves.toMatchObject([{ hasPin: false }]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "stops a profile asking for things, and lets it again",
    async () => {
      const service = await aService();

      await service.ensureDefault("ada", "Ada");

      const made = await service.create("ada", { name: "Byron", colour: COLOUR });

      await service.setControls(made.id, { mayRequest: false });

      await expect(service.standingOf(made.id)).resolves.toMatchObject({ mayRequest: false });

      await service.setControls(made.id, { mayRequest: true });

      await expect(service.standingOf(made.id)).resolves.toMatchObject({ mayRequest: true });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "hands the account to another of its profiles, and never to one on another account",
    async () => {
      const service = await aService();
      const owner = await service.ensureDefault("ada", "Ada");
      const made = await service.create("ada", { name: "Byron", colour: COLOUR });
      const theirs = await service.ensureDefault("grace", "Grace");

      await expect(service.handOver("ada", theirs.id)).resolves.toBe(false);
      await expect(service.handOver("ada", made.id)).resolves.toBe(true);
      await expect(service.list("ada")).resolves.toMatchObject([
        { id: made.id, isOwner: true },
        { id: owner.id, isOwner: false },
      ]);
      await expect(service.standingOf(theirs.id)).resolves.toMatchObject({ isOwner: true });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "makes a profile moved to another account its owner there",
    async () => {
      const service = await aService();

      await service.ensureDefault("ada", "Ada");

      const made = await service.create("ada", { name: "Byron", colour: COLOUR });

      await service.moveTo(made.id, "grace");

      await expect(service.standingOf(made.id)).resolves.toMatchObject({
        userId: "grace",
        isOwner: true,
      });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "draws each profile with its own face, and leaves the household’s alone when one changes",
    async () => {
      const db = await aMigratedDatabase();

      await db.insert(user).values([{ id: "ada", name: "Ada", email: "ada@example.com" }]);
      await db
        .insert(userProfile)
        .values({ userId: "ada", avatarStyle: "adventurer", avatarSeed: "household" });

      const service = createDatabaseProfileService(db, "/nowhere");
      const made = await service.create("ada", { name: "Kid", colour: COLOUR });
      const [listed] = await service.list("ada");

      expect(listed?.avatar).toEqual({ kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED });
      await expect(service.readAvatar(made.id)).resolves.toBeNull();

      await service.rename("ada", made.id, {
        name: "Kid",
        colour: COLOUR,
        avatar: { kind: "drawn", style: "adventurer", seed: "kid" },
      });

      const [household] = await db.select().from(userProfile).where(eq(userProfile.userId, "ada"));

      expect(household?.avatarSeed).toBe("household");
    },
    STARTING_POSTGRES_MS,
  );
  it(
    "keeps an uploaded photo as it came, serves only what was made from it, and frames it again without another upload",
    async () => {
      const db = await aMigratedDatabase();
      const directory = await mkdtemp(join(tmpdir(), "valence-profiles-"));

      await db.insert(user).values([{ id: "ada", name: "Ada", email: "ada@example.com" }]);

      const service = createDatabaseProfileService(db, directory);
      const made = await service.create("ada", { name: "Kid", colour: COLOUR });
      const upload = new Uint8Array(
        await sharp({ create: { width: 1290, height: 2796, channels: 3, background: "#e8503a" } })
          .png()
          .toBuffer(),
      );

      await expect(
        service.savePhoto("ada", made.id, { body: upload, contentType: "image/png" }),
      ).resolves.toBeNull();

      expect(
        new Uint8Array(await readFile(join(directory, "originals", `${made.id}.png`))),
      ).toEqual(upload);
      expect(await readdir(directory)).toEqual(["originals", "processed"]);

      const shown = await service.readAvatar(made.id);

      expect(shown?.contentType).toBe("image/webp");
      expect((await sharp(shown?.body).metadata()).height).toBe(1024);

      const framed = await sharp((await service.readAvatar(made.id, true))?.body).metadata();

      expect([framed.width, framed.height]).toEqual([512, 512]);

      await service.rename("ada", made.id, {
        name: "Kid",
        colour: COLOUR,
        avatar: {
          kind: "photo",
          isVideo: false,
          frame: { zoom: 4, x: 1, y: 1 },
          hasFramedPicture: false,
        },
      });

      const reframed = await sharp((await service.readAvatar(made.id, true))?.body).metadata();
      const [listed] = await service.list("ada");

      expect(reframed.width).toBe(323);
      expect(listed?.avatar).toEqual({
        kind: "photo",
        isVideo: false,
        frame: { zoom: 4, x: 1, y: 1 },
        hasFramedPicture: true,
      });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps one account’s profiles out of another’s list, and out of its reach",
    async () => {
      const service = await aService();
      const ada = await service.ensureDefault("ada", "Ada");
      const byron = await service.create("ada", { name: "Byron", colour: COLOUR });
      const grace = await service.ensureDefault("grace", "Grace");
      const hopper = await service.create("grace", { name: "Hopper", colour: COLOUR });

      await expect(service.belongsTo("ada", byron.id)).resolves.toBe(true);
      await expect(service.belongsTo("grace", byron.id)).resolves.toBe(false);
      await expect(service.remove("grace", byron.id)).resolves.toBe(false);

      expect((await service.list("ada")).map((one) => one.id)).toEqual([ada.id, byron.id]);
      expect((await service.list("grace")).map((one) => one.id)).toEqual([grace.id, hopper.id]);
      await expect(service.list("nobody")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "shows everyone as one face for each account, its owner’s, in alphabetical order",
    async () => {
      const service = await aService();

      await service.ensureDefault("ada", "Zoe");
      await service.create("ada", { name: "Byron", colour: COLOUR });
      await service.ensureDefault("grace", "Milo");

      expect((await service.listEveryone()).map((one) => one.name)).toEqual(["Milo", "Zoe"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "finds the account and the address behind a face, and nothing for a face that is not there",
    async () => {
      const service = await aService();
      const ada = await service.ensureDefault("ada", "Ada");
      const grace = await service.ensureDefault("grace", "Grace");

      await expect(service.findSignIn(ada.id)).resolves.toEqual({
        email: "ada@example.com",
        username: null,
      });
      await expect(service.findSignIn(grace.id)).resolves.toMatchObject({
        email: "grace@example.com",
      });
      await expect(service.accountOf(ada.id)).resolves.toBe("ada");
      await expect(service.findSignIn("missing")).resolves.toBeNull();
      await expect(service.accountOf("missing")).resolves.toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "refuses a profile more than an account may hold, without counting another account’s",
    async () => {
      const service = await aService();

      for (let made = 0; made < MOST_PROFILES; made += 1) {
        await service.create("ada", { name: `Profile ${made.toString()}`, colour: COLOUR });
      }

      await expect(service.create("ada", { name: "Another", colour: COLOUR })).rejects.toThrow(
        `An account may hold ${MOST_PROFILES.toString()} profiles.`,
      );
      await expect(service.list("ada")).resolves.toHaveLength(MOST_PROFILES);
      await expect(
        service.create("grace", { name: "Grace", colour: COLOUR }),
      ).resolves.toMatchObject({ isOwner: true });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "refuses a photo for another account’s profile, and one that is no picture or is too big",
    async () => {
      const service = await aService();
      const made = await service.ensureDefault("ada", "Ada");
      const aPicture = async (width: number) =>
        new Uint8Array(
          await sharp({ create: { width, height: 8, channels: 3, background: "#e8503a" } })
            .png()
            .toBuffer(),
        );
      const small = await aPicture(8);

      await expect(
        service.savePhoto("grace", made.id, { body: small, contentType: "image/png" }),
      ).resolves.toBe("notYours");
      await expect(
        service.savePhoto("ada", "missing", { body: small, contentType: "image/png" }),
      ).resolves.toBe("notYours");
      await expect(
        service.savePhoto("ada", made.id, { body: small, contentType: "video/webm" }),
      ).resolves.toBe("notAPicture");
      await expect(
        service.savePhoto("ada", made.id, { body: small, contentType: "image/jpeg" }),
      ).resolves.toBe("notAPicture");
      await expect(
        service.savePhoto("ada", made.id, {
          body: new TextEncoder().encode("not a picture"),
          contentType: "image/png",
        }),
      ).resolves.toBe("unreadable");
      await expect(
        service.savePhoto("ada", made.id, {
          body: new Uint8Array(MOST_BYTES + 1),
          contentType: "image/png",
        }),
      ).resolves.toBe("tooLarge");
      await expect(
        service.savePhoto("ada", made.id, {
          body: await aPicture(MOST_PIXELS_AN_EDGE + 1),
          contentType: "image/png",
        }),
      ).resolves.toBe("tooDetailed");
      await expect(service.list("ada")).resolves.toMatchObject([{ avatar: { kind: "initial" } }]);
    },
    STARTING_POSTGRES_MS,
  );
});
