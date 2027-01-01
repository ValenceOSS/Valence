import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { PLAIN_LOOK } from "@ValenceContracts/schemas/ProfileLook";
import { readStoredLook } from "@ValenceServer/profiles/readStoredLook";
import type { ProfileLook } from "@ValenceContracts/schemas/ProfileLook";
import { toneOfFilter } from "@ValenceContracts/functions/toneOfFilter";
import { SpokenLanguageSchema } from "@ValenceContracts/schemas/SpokenLanguage";
import { countAffected } from "@ValenceDatabase/countAffected";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { and, asc, desc, eq, lt } from "drizzle-orm";
import { drawAvatar, isAvatarStyle } from "@ValenceServer/profiles/drawAvatar";
import {
  extensionFor,
  whatIsWrongWithThePicture,
} from "@ValenceServer/profiles/whatIsWrongWithThePicture";
import { keepFace } from "@ValenceServer/pictures/keepFace";
import { readFace } from "@ValenceServer/pictures/readFace";
import { reframeFace } from "@ValenceServer/pictures/reframeFace";
import {
  FACES_COLOURED_AT_ONCE,
  colourFromThePicture,
} from "@ValenceServer/pictures/colourFromThePicture";
import { mapWithLimit } from "@ValenceCore/functions/mapWithLimit";
import { MOVING_FACE_TYPES } from "@ValenceServer/pictures/MOVING_FACE_TYPES";
import { pickOneFaceEach } from "@ValenceServer/profiles/pickOneFaceEach";
import { profileScreenTime, viewerProfile, user } from "@ValenceServer/db/Schema";
import { dropPrivatePlaylistsOf } from "@ValenceServer/playlists/dropPrivatePlaylistsOf";
import {
  STILL_WATCHING_DEFAULT,
  StillWatchingSchema,
} from "@ValenceContracts/schemas/StillWatching";
import {
  AvatarSchema,
  ProfileColourSchema,
  PROFILE_COLOURS,
} from "@ValenceContracts/schemas/ViewerProfile";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { ProfileService } from "@ValenceServer/profiles/ProfileService";
import type { ProfileColour, ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import {
  DEFAULT_DISCORD_PRESENCE,
  DiscordPresenceSchema,
} from "@ValenceContracts/schemas/DiscordPresence";
import type { DiscordPresence } from "@ValenceContracts/schemas/DiscordPresence";
import { t } from "@ValenceI18n/t";
import { MOST_PROFILES } from "@ValenceContracts/constants/MOST_PROFILES";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const [DEFAULT_COLOUR] = PROFILE_COLOURS;

type ProfileRow = {
  id: string;
  name: string;
  colour: string;
  avatarStyle: string | null;
  avatarSeed: string | null;
  photoPath: string | null;
  avatarLook: ViewerProfile["avatar"] | null;
  profileLook: ProfileLook | null;
  askStillWatchingAfter: number;
  showsWhatIamWatching: boolean;
  discordPresence: DiscordPresence | null;
  prefersBestCopy: boolean;
  showsSeasonalRows: boolean;
  skipsIntros: boolean;
  showsOnScreen: boolean;
  language: string | null;
  isOwner: boolean;
  pinHash: string | null;
  mayRequest: boolean;
  isKids: boolean;
  hidesExplicitMusic: boolean;
  mayJoinParties: boolean;
  mayChangeSettings: boolean;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Reads a profile's colour from what is stored, falling back to the default rather than failing —
 * a colour written by an older version should leave a profile plain, not unreadable.
 *
 * @param stored - The colour column as stored.
 * @returns The colour to draw with.
 */
const readColour = (stored: string): ProfileColour => {
  const parsed = ProfileColourSchema.safeParse(stored);

  return parsed.success ? parsed.data : DEFAULT_COLOUR;
};

/**
 * Reads what a profile is drawn with — an uploaded photograph and how it is framed, an orb or a
 * sketch with the picture kept of it, a drawn avatar, or its initial in its font — from the columns
 * that hold each, checked rather than trusted.
 *
 * @param row - The profile row as stored.
 * @returns What to draw.
 */
const readAvatarChoice = (row: ProfileRow): ViewerProfile["avatar"] => {
  const read = AvatarSchema.safeParse(row.avatarLook);
  const look = read.success ? read.data : null;

  if (look?.kind === "orb" || look?.kind === "sketch") {
    return look;
  }

  if (row.photoPath !== null) {
    return {
      kind: "photo",
      isVideo: MOVING_FACE_TYPES[extname(row.photoPath)] !== undefined,
      frame: look?.kind === "photo" ? look.frame : null,
      hasFramedPicture: MOVING_FACE_TYPES[extname(row.photoPath)] === undefined,
      ...(look?.kind === "photo" && look.filter !== undefined ? { filter: look.filter } : {}),
    };
  }

  if (row.avatarStyle !== null && row.avatarSeed !== null && isAvatarStyle(row.avatarStyle)) {
    return {
      kind: "drawn",
      style: row.avatarStyle,
      seed: row.avatarSeed,
      ...(look?.kind === "drawn" && look.isOnColour === true ? { isOnColour: true } : {}),
    };
  }

  return look?.kind === "initial"
    ? {
        kind: "initial",
        font: look.font,
        ...(look.colourTo === undefined ? {} : { colourTo: look.colourTo }),
      }
    : { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED };
};

/**
 * Turns a profile row into what the contract carries, reading the avatar back out of the several
 * columns that between them hold whichever kind was chosen.
 *
 * @param row - The row as stored.
 * @returns The profile, as the API describes one.
 */
const toProfile = (row: ProfileRow): ViewerProfile => ({
  id: row.id,
  name: row.name,
  colour: readColour(row.colour),
  avatar: readAvatarChoice(row),
  askStillWatchingAfter: StillWatchingSchema.catch(STILL_WATCHING_DEFAULT).parse(
    row.askStillWatchingAfter,
  ),
  showsWhatIamWatching: row.showsWhatIamWatching,
  discordPresence: DiscordPresenceSchema.catch(DEFAULT_DISCORD_PRESENCE).parse(
    row.discordPresence ?? {},
  ),
  prefersBestCopy: row.prefersBestCopy,
  showsSeasonalRows: row.showsSeasonalRows,
  skipsIntros: row.skipsIntros,
  showsOnScreen: row.showsOnScreen,
  language: SpokenLanguageSchema.nullable().catch(null).parse(row.language),
  isOwner: row.isOwner,
  hasPin: row.pinHash !== null,
  mayRequest: row.mayRequest,
  isKids: row.isKids,
  hidesExplicitMusic: row.hidesExplicitMusic,
  mayJoinParties: row.mayJoinParties,
  mayChangeSettings: row.mayChangeSettings,
  ...(row.profileLook === null ? {} : { look: readStoredLook(row.profileLook) ?? PLAIN_LOOK }),
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

/**
 * Turns a chosen avatar into the columns that hold it, so that choosing one kind clears whatever
 * the other kind had left behind. A photograph, an orb and a sketch keep the picture the upload
 * before this wrote, and carry how they look alongside it.
 *
 * @param avatar - What the profile should be drawn with.
 * @returns The columns to write.
 */
const avatarColumns = (
  avatar: ViewerProfile["avatar"] | undefined,
): {
  avatarStyle?: string | null;
  avatarSeed?: string | null;
  photoPath?: string | null;
  avatarLook: ViewerProfile["avatar"] | null;
} | null => {
  if (avatar === undefined) {
    return null;
  }

  if (avatar.kind === "drawn") {
    return {
      avatarStyle: avatar.style,
      avatarSeed: avatar.seed,
      photoPath: null,
      avatarLook: avatar.isOnColour === true ? avatar : null,
    };
  }

  if (avatar.kind === "initial") {
    return { avatarStyle: null, avatarSeed: null, photoPath: null, avatarLook: avatar };
  }

  if (avatar.kind === "photo") {
    return { avatarLook: avatar };
  }

  return { avatarStyle: null, avatarSeed: null, avatarLook: avatar };
};

const COLUMNS = {
  id: viewerProfile.id,
  name: viewerProfile.name,
  colour: viewerProfile.colour,
  avatarStyle: viewerProfile.avatarStyle,
  avatarSeed: viewerProfile.avatarSeed,
  photoPath: viewerProfile.photoPath,
  avatarLook: viewerProfile.avatarLook,
  profileLook: viewerProfile.profileLook,
  askStillWatchingAfter: viewerProfile.askStillWatchingAfter,
  showsWhatIamWatching: viewerProfile.showsWhatIamWatching,
  discordPresence: viewerProfile.discordPresence,
  prefersBestCopy: viewerProfile.prefersBestCopy,
  showsSeasonalRows: viewerProfile.showsSeasonalRows,
  skipsIntros: viewerProfile.skipsIntros,
  showsOnScreen: viewerProfile.showsOnScreen,
  language: viewerProfile.language,
  isOwner: viewerProfile.isOwner,
  pinHash: viewerProfile.pinHash,
  mayRequest: viewerProfile.mayRequest,
  isKids: viewerProfile.isKids,
  hidesExplicitMusic: viewerProfile.hidesExplicitMusic,
  mayJoinParties: viewerProfile.mayJoinParties,
  mayChangeSettings: viewerProfile.mayChangeSettings,
  createdAt: viewerProfile.createdAt,
  updatedAt: viewerProfile.updatedAt,
};

/**
 * The household's profiles, stored in Postgres, with their uploaded photographs on disk beside it.
 * Photographs are files rather than columns because they are large and are served directly; the row
 * holds only which file belongs to whom.
 *
 * @param db - The database to read and write.
 * @param photoDirectory - Where uploaded photographs are kept.
 * @returns The profile service.
 */
const createDatabaseProfileService = (
  db: AnyValenceDatabase,
  photoDirectory: string,
): ProfileService => {
  /**
   * Sets a profile's colour from its picture, where its colour comes from its picture and the
   * picture can be read, unless the picture changed since the profile was read; any other profile
   * keeps the colour it has.
   *
   * @param row - The profile as read.
   * @returns Whether its colour was set.
   */
  const colourFromItsPicture = (row: ProfileRow): Promise<boolean> =>
    colourFromThePicture(
      photoDirectory,
      { photoPath: row.photoPath, colour: row.colour, avatar: readAvatarChoice(row) },
      async (colour, photoPath) =>
        countAffected(
          await db
            .update(viewerProfile)
            .set({ colour, updatedAt: new Date() })
            .where(
              and(
                eq(viewerProfile.id, row.id),
                eq(viewerProfile.photoPath, photoPath),
                lt(viewerProfile.updatedAt, new Date(row.updatedAt.getTime() + 1)),
              ),
            ),
        ) > 0,
    );

  /**
   * Sets a profile's colour from its picture as it is now, where its colour comes from its picture.
   *
   * @param profileId - The profile.
   * @returns Whether its colour was set.
   */
  const recolour = async (profileId: string): Promise<boolean> => {
    const [row] = await db
      .select(COLUMNS)
      .from(viewerProfile)
      .where(eq(viewerProfile.id, profileId))
      .limit(1);

    return row === undefined ? false : colourFromItsPicture(row);
  };

  const listFor = async (userId: string): Promise<ViewerProfile[]> => {
    const rows = await db
      .select(COLUMNS)
      .from(viewerProfile)
      .where(eq(viewerProfile.userId, userId))
      .orderBy(desc(viewerProfile.isOwner), asc(viewerProfile.createdAt), asc(viewerProfile.id));

    return rows.map(toProfile);
  };

  /**
   * Finds the profile an account watches under, creating its owner profile, named after the
   * account, where it has none. Requests that make one at once all land on the same profile, since
   * an account can hold only one owner.
   *
   * @param userId - The account being asked about.
   * @param name - What to call the profile where one has to be made.
   * @returns The profile to use.
   */
  const ensure = async (userId: string, name: string): Promise<ViewerProfile> => {
    const [first] = await listFor(userId);

    if (first !== undefined) {
      return first;
    }

    await insertUnlessPresent(db, viewerProfile, {
      values: [
        {
          id: randomUUID(),
          userId,
          name: name.trim() === "" ? t("server.profiles.databaseProfileService.me") : name.trim(),
          colour: DEFAULT_COLOUR,
          isOwner: true,
        },
      ],
      target: viewerProfile.ownerOf,
    });

    const [kept] = await listFor(userId);

    if (kept === undefined) {
      throw new Error(`No profile could be made for account ${userId}.`);
    }

    return kept;
  };

  return {
    list: listFor,

    ensureDefault: ensure,

    create: async (userId, request) => {
      const existing = await listFor(userId);

      if (existing.length >= MOST_PROFILES) {
        throw new Error(`An account may hold ${MOST_PROFILES.toString()} profiles.`);
      }

      const created = {
        id: randomUUID(),
        userId,
        name: request.name,
        colour: request.colour,
        isOwner: existing.length === 0,
      };

      await db.insert(viewerProfile).values(created);

      return {
        id: created.id,
        name: created.name,
        colour: created.colour,
        avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
        askStillWatchingAfter: STILL_WATCHING_DEFAULT,
        showsWhatIamWatching: false,
        discordPresence: DEFAULT_DISCORD_PRESENCE,
        prefersBestCopy: false,
        showsSeasonalRows: true,
        skipsIntros: false,
        showsOnScreen: true,
        language: null,
        isOwner: created.isOwner,
        hasPin: false,
        ...NO_PROFILE_CONTROLS,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    },

    rename: async (userId, profileId, request) => {
      const chosen = avatarColumns(request.avatar);

      const changed = countAffected(
        await db
          .update(viewerProfile)
          .set({
            ...(request.askStillWatchingAfter === undefined
              ? {}
              : { askStillWatchingAfter: request.askStillWatchingAfter }),
            ...(request.showsWhatIamWatching === undefined
              ? {}
              : { showsWhatIamWatching: request.showsWhatIamWatching }),
            ...(request.discordPresence === undefined
              ? {}
              : { discordPresence: request.discordPresence }),
            ...(request.prefersBestCopy === undefined
              ? {}
              : { prefersBestCopy: request.prefersBestCopy }),
            ...(request.showsSeasonalRows === undefined
              ? {}
              : { showsSeasonalRows: request.showsSeasonalRows }),
            ...(request.skipsIntros === undefined ? {} : { skipsIntros: request.skipsIntros }),
            ...(request.showsOnScreen === undefined
              ? {}
              : { showsOnScreen: request.showsOnScreen }),
            ...(request.language === undefined ? {} : { language: request.language }),
            ...(request.look === undefined ? {} : { profileLook: request.look }),
            name: request.name,
            colour: request.colour,
            updatedAt: new Date(),
            ...chosen,
          })
          .where(and(eq(viewerProfile.id, profileId), eq(viewerProfile.userId, userId))),
      );

      if (changed > 0 && request.avatar?.kind === "photo") {
        const [framed] = await db
          .select({ photoPath: viewerProfile.photoPath })
          .from(viewerProfile)
          .where(eq(viewerProfile.id, profileId))
          .limit(1);

        if (framed?.photoPath !== null && framed?.photoPath !== undefined) {
          await reframeFace(
            photoDirectory,
            framed.photoPath,
            request.avatar.frame,
            toneOfFilter(request.avatar.filter),
          );
        }
      }

      if (changed > 0) {
        await recolour(profileId);
      }

      return changed > 0;
    },

    remove: async (userId, profileId) => {
      const existing = await listFor(userId);

      if (existing.length <= 1 || !existing.some((one) => one.id === profileId && !one.isOwner)) {
        return false;
      }

      await dropPrivatePlaylistsOf(db, [profileId]);

      const removed = countAffected(
        await db
          .delete(viewerProfile)
          .where(and(eq(viewerProfile.id, profileId), eq(viewerProfile.userId, userId))),
      );

      return removed > 0;
    },

    belongsTo: async (userId, profileId) => {
      const rows = await db
        .select({ id: viewerProfile.id })
        .from(viewerProfile)
        .where(and(eq(viewerProfile.id, profileId), eq(viewerProfile.userId, userId)))
        .limit(1);

      return rows.length > 0;
    },

    listEveryone: async () => {
      const rows = await db
        .select({
          userId: user.id,
          userName: user.name,
          createdAt: user.createdAt,
          profile: COLUMNS,
        })
        .from(user)
        .leftJoin(viewerProfile, eq(viewerProfile.userId, user.id))
        .orderBy(asc(user.createdAt));

      return pickOneFaceEach(rows)
        .flatMap((row) => (row.profile === null ? [] : [toProfile(row.profile)]))
        .sort((one, other) => one.name.localeCompare(other.name));
    },

    accountOf: async (profileId) => {
      const rows = await db
        .select({ userId: viewerProfile.userId })
        .from(viewerProfile)
        .where(eq(viewerProfile.id, profileId))
        .limit(1);

      return rows[0]?.userId ?? null;
    },

    standingOf: async (profileId) => {
      const [row] = await db
        .select({
          id: viewerProfile.id,
          userId: viewerProfile.userId,
          name: viewerProfile.name,
          isOwner: viewerProfile.isOwner,
          mayRequest: viewerProfile.mayRequest,
          isKids: viewerProfile.isKids,
          hidesExplicitMusic: viewerProfile.hidesExplicitMusic,
          mayJoinParties: viewerProfile.mayJoinParties,
          mayChangeSettings: viewerProfile.mayChangeSettings,
          pinHash: viewerProfile.pinHash,
          pinFailures: viewerProfile.pinFailures,
          pinLockedUntil: viewerProfile.pinLockedUntil,
          weekdayMinutes: profileScreenTime.weekdayMinutes,
          weekendMinutes: profileScreenTime.weekendMinutes,
          bedtimeFrom: profileScreenTime.bedtimeFrom,
        })
        .from(viewerProfile)
        .leftJoin(profileScreenTime, eq(profileScreenTime.profileId, viewerProfile.id))
        .where(eq(viewerProfile.id, profileId))
        .limit(1);

      if (row === undefined) {
        return null;
      }

      const { weekdayMinutes, weekendMinutes, bedtimeFrom, ...standing } = row;

      return {
        ...standing,
        isScreenTimed: weekdayMinutes !== null || weekendMinutes !== null || bedtimeFrom !== null,
      };
    },

    setPin: async (profileId, pinHash) => {
      await db
        .update(viewerProfile)
        .set({ pinHash, pinFailures: 0, pinLockedUntil: null, updatedAt: new Date() })
        .where(eq(viewerProfile.id, profileId));
    },

    setPinTries: async (profileId, failures, lockedUntil) => {
      await db
        .update(viewerProfile)
        .set({ pinFailures: failures, pinLockedUntil: lockedUntil })
        .where(eq(viewerProfile.id, profileId));
    },

    claimAPinTry: (profileId, at, lockFor) =>
      db.transaction(async (tx) => {
        const [row] = await tx
          .select({
            failures: viewerProfile.pinFailures,
            lockedUntil: viewerProfile.pinLockedUntil,
          })
          .from(viewerProfile)
          .where(eq(viewerProfile.id, profileId))
          .for("update");

        if (row === undefined) {
          return null;
        }

        if (row.lockedUntil !== null && row.lockedUntil.getTime() > at.getTime()) {
          return { kind: "locked", until: row.lockedUntil } as const;
        }

        const failures = row.failures + 1;
        const lockedUntil = lockFor(failures);

        await tx
          .update(viewerProfile)
          .set({ pinFailures: failures, pinLockedUntil: lockedUntil })
          .where(eq(viewerProfile.id, profileId));

        return { kind: "counted", failures, lockedUntil } as const;
      }),

    setControls: async (profileId, controls) => {
      await db
        .update(viewerProfile)
        .set({ ...controls, updatedAt: new Date() })
        .where(eq(viewerProfile.id, profileId));
    },

    handOver: async (userId, profileId) => {
      const existing = await listFor(userId);

      if (!existing.some((one) => one.id === profileId)) {
        return false;
      }

      await db.transaction(async (tx) => {
        await tx
          .update(viewerProfile)
          .set({ isOwner: false, updatedAt: new Date() })
          .where(eq(viewerProfile.userId, userId));
        await tx
          .update(viewerProfile)
          .set({ isOwner: true, updatedAt: new Date() })
          .where(and(eq(viewerProfile.id, profileId), eq(viewerProfile.userId, userId)));
      });

      return true;
    },

    findSignIn: async (profileId) => {
      const rows = await db
        .select({ email: user.email, username: user.username })
        .from(viewerProfile)
        .innerJoin(user, eq(user.id, viewerProfile.userId))
        .where(eq(viewerProfile.id, profileId))
        .limit(1);

      return rows[0] ?? null;
    },

    readAvatar: async (profileId, isFramed = false) => {
      const rows = await db
        .select(COLUMNS)
        .from(viewerProfile)
        .where(eq(viewerProfile.id, profileId))
        .limit(1);
      const face = rows[0];

      if (face === undefined) {
        return null;
      }

      const choice = readAvatarChoice(face);

      if (choice.kind === "drawn") {
        return {
          body: new TextEncoder().encode(
            drawAvatar(
              choice.style,
              choice.seed,
              choice.isOnColour === true ? readColour(face.colour) : null,
            ),
          ),
          contentType: "image/svg+xml",
        };
      }

      return choice.kind !== "initial" && face.photoPath !== null
        ? readFace(photoDirectory, face.photoPath, isFramed)
        : null;
    },

    savePhoto: async (userId, profileId, photo) => {
      const [owned] = await db
        .select({ avatarLook: viewerProfile.avatarLook })
        .from(viewerProfile)
        .where(and(eq(viewerProfile.id, profileId), eq(viewerProfile.userId, userId)))
        .limit(1);

      if (owned === undefined) {
        return "notYours";
      }

      const wrong = await whatIsWrongWithThePicture(photo);

      if (wrong !== null) {
        return wrong;
      }

      const name = `${profileId}${extensionFor(photo.contentType) ?? ".png"}`;
      const unkept = await keepFace(
        photoDirectory,
        name,
        photo.body,
        owned.avatarLook?.kind === "photo" ? owned.avatarLook.frame : null,
        toneOfFilter(owned.avatarLook?.kind === "photo" ? owned.avatarLook.filter : undefined),
      );

      if (unkept !== null) {
        return unkept;
      }

      await db
        .update(viewerProfile)
        .set({ photoPath: name, avatarStyle: null, avatarSeed: null, updatedAt: new Date() })
        .where(eq(viewerProfile.id, profileId));
      await recolour(profileId);

      return null;
    },

    colourEveryPictureFace: async () => {
      const rows = await db.select(COLUMNS).from(viewerProfile);
      const coloured = await mapWithLimit(rows, FACES_COLOURED_AT_ONCE, (row) =>
        colourFromItsPicture(row),
      );

      return coloured.filter(Boolean).length;
    },

    moveTo: async (profileId, newOwnerId) => {
      const moved = countAffected(
        await db
          .update(viewerProfile)
          .set({ userId: newOwnerId, isOwner: true, updatedAt: new Date() })
          .where(eq(viewerProfile.id, profileId)),
      );

      return moved > 0;
    },
  };
};

export { createDatabaseProfileService };
