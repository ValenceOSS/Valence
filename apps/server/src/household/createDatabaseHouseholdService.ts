import { countAffected } from "@ValenceDatabase/countAffected";
import { keepFace } from "@ValenceServer/pictures/keepFace";
import { readFace } from "@ValenceServer/pictures/readFace";
import { reframeFace } from "@ValenceServer/pictures/reframeFace";
import {
  FACES_COLOURED_AT_ONCE,
  colourFromThePicture,
} from "@ValenceServer/pictures/colourFromThePicture";
import { mapWithLimit } from "@ValenceCore/functions/mapWithLimit";
import { MOVING_FACE_TYPES } from "@ValenceServer/pictures/MOVING_FACE_TYPES";
import { extname } from "node:path";
import { and, eq, lt } from "drizzle-orm";
import { userProfile } from "@ValenceServer/db/Schema";
import { drawAvatar, isAvatarStyle } from "@ValenceServer/profiles/drawAvatar";
import {
  extensionFor,
  whatIsWrongWithThePicture,
} from "@ValenceServer/profiles/whatIsWrongWithThePicture";
import { PhotoFrameSchema, ProfileColourSchema } from "@ValenceContracts/schemas/ViewerProfile";
import { HOUSEHOLD_LIMITS, householdPhotoName } from "@ValenceServer/household/HouseholdPicture";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { HouseholdRequest } from "@ValenceContracts/schemas/Household";
import type { Avatar, PhotoFrame } from "@ValenceContracts/schemas/ViewerProfile";
import type { HouseholdService } from "@ValenceServer/household/HouseholdService";

type HouseholdRow = {
  displayName: string | null;
  colour: string | null;
  avatarStyle: string | null;
  avatarSeed: string | null;
  photoPath: string | null;
  photoFrame: PhotoFrame | null;
  avatarOnColour: boolean | null;
  onboardedAt: Date | null;
  updatedAt: Date;
};

const COLUMNS = {
  displayName: userProfile.displayName,
  colour: userProfile.colour,
  avatarStyle: userProfile.avatarStyle,
  avatarSeed: userProfile.avatarSeed,
  photoPath: userProfile.photoPath,
  photoFrame: userProfile.photoFrame,
  avatarOnColour: userProfile.avatarOnColour,
  onboardedAt: userProfile.onboardedAt,
  updatedAt: userProfile.updatedAt,
};

/**
 * Reads the picture a household chose for itself, from the columns that between them hold whichever
 * kind was chosen, or nothing where it chose none and so is drawn as its owner is.
 *
 * @param row - The household row as stored.
 * @returns Its own picture, or null where it has none.
 */
const readAvatarChoice = (row: HouseholdRow): Avatar | null => {
  if (row.photoPath !== null) {
    const isMoving = MOVING_FACE_TYPES[extname(row.photoPath)] !== undefined;

    return {
      kind: "photo",
      isVideo: isMoving,
      frame: PhotoFrameSchema.nullable().catch(null).parse(row.photoFrame),
      hasFramedPicture: !isMoving,
    };
  }

  if (row.avatarStyle !== null && row.avatarSeed !== null && isAvatarStyle(row.avatarStyle)) {
    return {
      kind: "drawn",
      style: row.avatarStyle,
      seed: row.avatarSeed,
      ...(row.avatarOnColour === true ? { isOnColour: true } : {}),
    };
  }

  return null;
};

/**
 * Turns a chosen avatar into the columns that hold it, so that choosing one kind clears whatever
 * another kind left behind, and choosing none, or an initial, leaves the household drawn as its
 * owner is. Choosing a photograph keeps the one uploaded and says only where it sits in its circle.
 *
 * @param avatar - What the household should be drawn with, or null for nothing of its own.
 * @returns The columns to write, or nothing where the picture is not being changed.
 */
const avatarColumns = (
  avatar: HouseholdRequest["avatar"],
): {
  avatarStyle?: string | null;
  avatarSeed?: string | null;
  photoPath?: string | null;
  photoFrame?: PhotoFrame | null;
  avatarOnColour?: boolean | null;
} | null => {
  if (avatar === undefined) {
    return null;
  }

  if (avatar?.kind === "photo") {
    return { photoFrame: avatar.frame };
  }

  return avatar?.kind === "drawn"
    ? {
        avatarStyle: avatar.style,
        avatarSeed: avatar.seed,
        avatarOnColour: avatar.isOnColour === true,
        photoPath: null,
        photoFrame: null,
      }
    : {
        avatarStyle: null,
        avatarSeed: null,
        avatarOnColour: null,
        photoPath: null,
        photoFrame: null,
      };
};

/**
 * The household as Postgres holds it: what it is called, what it is drawn with, and whether anybody
 * has finished setting it up.
 *
 * A household is an account, and `user_profile` is the row that has always described one — it simply
 * had nothing in it anybody read. This is the first thing to read it.
 *
 * @param db - The database to read and write.
 * @param pictureDirectory - Where uploaded household pictures are kept.
 * @returns The household store.
 */
const createDatabaseHouseholdService = (
  db: AnyValenceDatabase,
  pictureDirectory: string,
): HouseholdService => {
  const rowFor = async (userId: string): Promise<HouseholdRow | undefined> => {
    const rows = await db
      .select(COLUMNS)
      .from(userProfile)
      .where(eq(userProfile.userId, userId))
      .limit(1);

    return rows[0];
  };

  /**
   * Sets an account's own colour from its own picture, where it has one that gives its colour and
   * can be read, unless the picture changed since the account was read; any other account keeps
   * the colour it has.
   *
   * @param userId - The account.
   * @param row - The account's face as read.
   * @returns Whether its colour was set.
   */
  const colourFromItsPicture = (userId: string, row: HouseholdRow | undefined): Promise<boolean> =>
    row === undefined
      ? Promise.resolve(false)
      : colourFromThePicture(
          pictureDirectory,
          { photoPath: row.photoPath, colour: row.colour, avatar: readAvatarChoice(row) },
          async (colour, photoPath) =>
            countAffected(
              await db
                .update(userProfile)
                .set({ colour, updatedAt: new Date() })
                .where(
                  and(
                    eq(userProfile.userId, userId),
                    eq(userProfile.photoPath, photoPath),
                    lt(userProfile.updatedAt, new Date(row.updatedAt.getTime() + 1)),
                  ),
                ),
            ) > 0,
        );

  return {
    read: async (userId) => {
      const row = await rowFor(userId);

      if (row === undefined) {
        return { name: null, colour: null, avatar: null, updatedAt: new Date(0).toISOString() };
      }

      const name = row.displayName?.trim() ?? "";

      return {
        name: name === "" ? null : name,
        colour: ProfileColourSchema.nullable().catch(null).parse(row.colour),
        avatar: readAvatarChoice(row),
        updatedAt: row.updatedAt.toISOString(),
      };
    },

    isOnboarded: async (userId) => {
      const row = await rowFor(userId);

      return row !== undefined && row.onboardedAt !== null;
    },

    change: async (userId, request: HouseholdRequest) => {
      const chosen = avatarColumns(request.avatar);

      const changed = countAffected(
        await db
          .update(userProfile)
          .set({
            ...(request.name === undefined ? {} : { displayName: request.name }),
            ...(request.colour === undefined ? {} : { colour: request.colour }),
            ...chosen,
            updatedAt: new Date(),
          })
          .where(eq(userProfile.userId, userId)),
      );

      if (changed > 0 && request.avatar?.kind === "photo") {
        const row = await rowFor(userId);

        if (row?.photoPath !== null && row?.photoPath !== undefined) {
          await reframeFace(pictureDirectory, row.photoPath, request.avatar.frame);
        }
      }

      if (changed > 0) {
        await colourFromItsPicture(userId, await rowFor(userId));
      }

      return changed > 0;
    },

    finishOnboarding: async (userId) => {
      const changed = countAffected(
        await db
          .update(userProfile)
          .set({ onboardedAt: new Date(), updatedAt: new Date() })
          .where(eq(userProfile.userId, userId)),
      );

      return changed > 0;
    },

    wayInOf: async (userId) => {
      const [row] = await db
        .select({ wayInId: userProfile.wayInId })
        .from(userProfile)
        .where(eq(userProfile.userId, userId))
        .limit(1);

      return row?.wayInId ?? null;
    },

    accountOfWayIn: async (wayInId) => {
      const [row] = await db
        .select({ userId: userProfile.userId })
        .from(userProfile)
        .where(eq(userProfile.wayInId, wayInId))
        .limit(1);

      return row?.userId ?? null;
    },

    readAvatar: async (userId, isFramed = false) => {
      const row = await rowFor(userId);

      if (row === undefined) {
        return null;
      }

      const choice = readAvatarChoice(row);

      if (choice?.kind === "drawn") {
        return {
          body: new TextEncoder().encode(
            drawAvatar(
              choice.style,
              choice.seed,
              choice.isOnColour === true
                ? (ProfileColourSchema.nullable().catch(null).parse(row.colour) ?? null)
                : null,
            ),
          ),
          contentType: "image/svg+xml",
        };
      }

      return choice?.kind === "photo" && row.photoPath !== null
        ? readFace(pictureDirectory, row.photoPath, isFramed)
        : null;
    },

    savePhoto: async (userId, photo, frame) => {
      const wrong = await whatIsWrongWithThePicture(photo, HOUSEHOLD_LIMITS);

      if (wrong !== null) {
        return wrong;
      }

      const name = householdPhotoName(userId, extensionFor(photo.contentType) ?? ".png");
      const framed = frame === undefined ? ((await rowFor(userId))?.photoFrame ?? null) : frame;
      const unkept = await keepFace(pictureDirectory, name, photo.body, framed);

      if (unkept !== null) {
        return unkept;
      }

      const changed = countAffected(
        await db
          .update(userProfile)
          .set({
            photoPath: name,
            photoFrame: framed,
            avatarStyle: null,
            avatarSeed: null,
            avatarOnColour: null,
            updatedAt: new Date(),
          })
          .where(eq(userProfile.userId, userId)),
      );

      if (changed === 0) {
        return "notYours";
      }

      await colourFromItsPicture(userId, await rowFor(userId));

      return null;
    },

    colourEveryPictureFace: async () => {
      const rows = await db.select({ userId: userProfile.userId, ...COLUMNS }).from(userProfile);
      const coloured = await mapWithLimit(rows, FACES_COLOURED_AT_ONCE, (row) =>
        colourFromItsPicture(row.userId, row),
      );

      return coloured.filter(Boolean).length;
    },
  };
};

export { createDatabaseHouseholdService };
