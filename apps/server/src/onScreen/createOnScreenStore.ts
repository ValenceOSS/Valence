import { and, desc, eq, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import { CastMemberSchema } from "@ValenceContracts/schemas/Library";
import { upsert } from "@ValenceDatabase/upsert";
import { heldOnThisServer } from "@ValenceServer/visibility/heldOnThisServer";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import { library, mediaItem, mediaOnScreen } from "@ValenceServer/db/Schema";
import { HeldAppearancesSchema, HeldSongsSchema } from "@ValenceServer/onScreen/HeldOnScreen";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { CastMember } from "@ValenceContracts/schemas/Library";
import type { HeldAppearances, HeldSongs } from "@ValenceServer/onScreen/HeldOnScreen";

const CastSchema = CastMemberSchema.array().catch([]);

const DAY_MS = 24 * 60 * 60 * 1000;

const LISTENS_AGAIN_AFTER_MS = 30 * DAY_MS;

const TRIES_AGAIN_AFTER_MS = 7 * DAY_MS;

type Wanted = { faces: boolean; songs: boolean };

type TitleToLookThrough = {
  path: string;
  foundIn: string;
  title: string;
  cast: CastMember[];
  hasFaces: boolean;
  hasSongs: boolean;
};

type OnScreenStore = {
  waiting: (wanted: Wanted) => Promise<string[]>;
  find: (mediaId: string) => Promise<TitleToLookThrough | null>;
  read: (
    mediaId: string,
  ) => Promise<{ cast: CastMember[]; faces: HeldAppearances; songs: HeldSongs } | null>;
  keepFaces: (mediaId: string, foundIn: string, faces: HeldAppearances) => Promise<void>;
  keepSongs: (mediaId: string, foundIn: string, songs: HeldSongs) => Promise<void>;
  putOff: (mediaId: string, foundIn: string, kind: "faces" | "songs") => Promise<void>;
};

/**
 * What a title was when it was looked through: its file, or files, as they were last changed, and
 * what the catalogue says it is.
 *
 * @returns The expression, over `mediaItem`.
 */
const asItIsNow = () =>
  sql<string>`concat(${mediaItem.modifiedAtMs}, ':', ${mediaItem.sizeBytes}, ':', coalesce(${mediaItem.externalId}, ''))`;

/**
 * Keeps who was seen and which songs were heard in each film and episode, with what the title was
 * when they were found, so one whose file is replaced or whose match is corrected is looked through
 * again. Only titles whose files are on this server are looked through. Only catalogue ids
 * and times are kept, and the names, roles and photos are read from the title's own cast, so a
 * corrected cast is what is shown. A title no song was heard in is listened to again after a month,
 * since a soundtrack often comes out after the title does, and one that failed is left for a week.
 *
 * @param db - The database.
 * @returns The store.
 */
const createOnScreenStore = (db: AnyValenceDatabase): OnScreenStore => {
  const rowOf = async (mediaId: string) => {
    const [row] = await db
      .select({
        path: mediaItem.path,
        foundIn: asItIsNow(),
        title: mediaItem.title,
        seriesTitle: mediaItem.seriesTitle,
        castMembers: mediaItem.castMembers,
        guestStars: mediaItem.guestStars,
        faces: mediaOnScreen.faces,
        facesOf: mediaOnScreen.facesOf,
        facesAgainAfter: mediaOnScreen.facesAgainAfter,
        songs: mediaOnScreen.songs,
        songsOf: mediaOnScreen.songsOf,
        songsAgainAfter: mediaOnScreen.songsAgainAfter,
      })
      .from(mediaItem)
      .leftJoin(mediaOnScreen, eq(mediaOnScreen.mediaItemId, mediaItem.id))
      .where(eq(mediaItem.id, mediaId));

    return row === undefined
      ? null
      : {
          ...row,
          cast: [
            ...CastSchema.parse(row.guestStars ?? []),
            ...CastSchema.parse(row.castMembers ?? []),
          ],
        };
  };

  return {
    waiting: async (wanted) => {
      const rows = await db
        .select({ id: mediaItem.id })
        .from(mediaItem)
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .leftJoin(mediaOnScreen, eq(mediaOnScreen.mediaItemId, mediaItem.id))
        .where(
          and(
            inArray(library.kind, ["movies", "shows", "anime"]),
            heldOnThisServer(),
            isNull(mediaItem.extraKind),
            isStillThere(),
            or(
              ...(wanted.faces
                ? [
                    isNull(mediaOnScreen.facesOf),
                    ne(mediaOnScreen.facesOf, asItIsNow()),
                    lt(mediaOnScreen.facesAgainAfter, new Date()),
                  ]
                : []),
              ...(wanted.songs
                ? [
                    isNull(mediaOnScreen.songsOf),
                    ne(mediaOnScreen.songsOf, asItIsNow()),
                    lt(mediaOnScreen.songsAgainAfter, new Date()),
                  ]
                : []),
            ),
          ),
        )
        .orderBy(desc(mediaItem.addedAt));

      return rows.map((row) => row.id);
    },

    find: async (mediaId) => {
      const row = await rowOf(mediaId);

      return row === null
        ? null
        : {
            path: row.path,
            foundIn: row.foundIn,
            title: row.seriesTitle ?? row.title,
            cast: row.cast,
            hasFaces:
              row.facesOf === row.foundIn &&
              (row.facesAgainAfter === null || row.facesAgainAfter > new Date()),
            hasSongs:
              row.songsOf === row.foundIn &&
              (row.songsAgainAfter === null || row.songsAgainAfter > new Date()),
          };
    },

    read: async (mediaId) => {
      const row = await rowOf(mediaId);

      return row === null
        ? null
        : {
            cast: row.cast,
            faces:
              row.facesOf === row.foundIn ? HeldAppearancesSchema.catch([]).parse(row.faces) : [],
            songs: row.songsOf === row.foundIn ? HeldSongsSchema.catch([]).parse(row.songs) : [],
          };
    },

    keepFaces: (mediaId, facesOf, faces) =>
      upsert(db, mediaOnScreen, {
        values: [{ mediaItemId: mediaId, faces, facesOf, facesAgainAfter: null }],
        target: mediaOnScreen.mediaItemId,
        set: { faces, facesOf, facesAgainAfter: null },
      }),

    keepSongs: (mediaId, songsOf, songs) => {
      const songsAgainAfter =
        songs.length === 0 ? new Date(Date.now() + LISTENS_AGAIN_AFTER_MS) : null;

      return upsert(db, mediaOnScreen, {
        values: [{ mediaItemId: mediaId, songs, songsOf, songsAgainAfter }],
        target: mediaOnScreen.mediaItemId,
        set: { songs, songsOf, songsAgainAfter },
      });
    },

    putOff: (mediaId, foundIn, kind) => {
      const again = new Date(Date.now() + TRIES_AGAIN_AFTER_MS);
      const set =
        kind === "faces"
          ? { faces: [], facesOf: foundIn, facesAgainAfter: again }
          : { songs: [], songsOf: foundIn, songsAgainAfter: again };

      return upsert(db, mediaOnScreen, {
        values: [{ mediaItemId: mediaId, ...set }],
        target: mediaOnScreen.mediaItemId,
        set,
      });
    },
  };
};

export type { OnScreenStore, TitleToLookThrough };

export { createOnScreenStore };
