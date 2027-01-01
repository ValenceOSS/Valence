import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import { heldOnThisServer } from "@ValenceServer/visibility/heldOnThisServer";
import { hasSomethingStillThere } from "@ValenceServer/visibility/hasSomethingStillThere";
import { and, eq, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import type { HealthItem, HealthList } from "@ValenceContracts/schemas/LibraryHealth";
import { library, mediaItem, series } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { findDuplicates } from "@ValenceServer/health/findDuplicates";
import { countProblemTitles } from "@ValenceServer/health/countProblemTitles";
import { firstWholeGroups } from "@ValenceServer/health/firstWholeGroups";
import type { LibraryHealthReader } from "@ValenceServer/health/LibraryHealthReader";
import { readUnreadableFiles } from "@ValenceServer/health/readUnreadableFiles";

const SHOWN = 100;

const WATCHED_KINDS = ["movies", "shows", "anime"];

/**
 * Builds the reader of what is wrong in this server's films and series: titles the catalogue never
 * matched, matched films with no poster, titles that are there twice, titles whose files could not
 * be read, and files a scan could not add at all. Each list says how many there are and names the
 * first hundred.
 *
 * @param db - The database to read.
 * @param now - The clock.
 * @param find - Whether something a scan could not read is still on disk, what it is, and how big.
 * @returns The reader.
 */
const createLibraryHealthReader =
  (
    db: AnyValenceDatabase,
    now: () => Date = () => new Date(),
    find?: (path: string) => Promise<{ isFolder: boolean; sizeBytes: number | null } | null>,
  ): LibraryHealthReader =>
  async () => {
    const topLevel = and(
      isNull(mediaItem.parentId),
      isNull(mediaItem.extraKind),
      inArray(library.kind, WATCHED_KINDS),
      heldOnThisServer(),
      isStillThere(),
    );
    const columns = {
      id: mediaItem.id,
      title: mediaItem.title,
      year: mediaItem.year,
      libraryId: mediaItem.libraryId,
      libraryName: library.name,
      path: mediaItem.path,
    };

    const listOf = (
      rows: readonly Omit<HealthItem, "group">[],
      total = rows.length,
    ): HealthList => ({
      total,
      items: rows.slice(0, SHOWN).map((row) => ({ ...row, group: null })),
    });

    const [unmatchedFilms, unmatchedSeries, noArtwork, unreadable, placed, files] =
      await Promise.all([
        db
          .select(columns)
          .from(mediaItem)
          .innerJoin(library, eq(library.id, mediaItem.libraryId))
          .where(
            and(
              topLevel,
              isNull(mediaItem.seriesId),
              or(isNull(mediaItem.externalId), eq(mediaItem.externalId, "")),
            ),
          ),
        db
          .select({
            id: series.id,
            title: series.title,
            libraryId: series.libraryId,
            libraryName: library.name,
            path: sql<string>`coalesce((select min(${mediaItem.path}) from ${mediaItem} where ${mediaItem.seriesId} = ${series.id} and ${mediaItem.missingSince} is null), ${series.key})`,
          })
          .from(series)
          .innerJoin(library, eq(library.id, series.libraryId))
          .where(
            and(
              or(isNull(series.externalId), eq(series.externalId, "")),
              inArray(library.kind, WATCHED_KINDS),
              hasSomethingStillThere(db),
            ),
          ),
        db
          .select(columns)
          .from(mediaItem)
          .innerJoin(library, eq(library.id, mediaItem.libraryId))
          .where(
            and(
              topLevel,
              isNull(mediaItem.seriesId),
              isNotNull(mediaItem.externalId),
              isNull(mediaItem.posterUrl),
            ),
          ),
        db
          .select({ ...columns, seriesId: mediaItem.seriesId })
          .from(mediaItem)
          .innerJoin(library, eq(library.id, mediaItem.libraryId))
          .where(
            and(
              topLevel,
              or(
                lte(mediaItem.durationSeconds, 0),
                and(eq(mediaItem.width, 0), eq(mediaItem.height, 0)),
              ),
            ),
          ),
        db
          .select({
            id: mediaItem.id,
            externalId: mediaItem.externalId,
            seriesId: mediaItem.seriesId,
            seasonNumber: mediaItem.seasonNumber,
            episodeNumber: mediaItem.episodeNumber,
          })
          .from(mediaItem)
          .innerJoin(library, eq(library.id, mediaItem.libraryId))
          .where(topLevel),
        readUnreadableFiles(db, find),
      ]);

    const duplicated = findDuplicates(placed);
    const titles = countProblemTitles([
      ...unmatchedFilms.map((row) => ({ id: row.id, seriesId: null })),
      ...unmatchedSeries.map((row) => ({ id: row.id, seriesId: null })),
      ...noArtwork.map((row) => ({ id: row.id, seriesId: null })),
      ...unreadable,
      ...placed.filter((row) => duplicated.has(row.id)),
    ]);
    const shownDuplicates = firstWholeGroups(duplicated, SHOWN);
    const duplicateRows =
      shownDuplicates.length === 0
        ? []
        : await db
            .select(columns)
            .from(mediaItem)
            .innerJoin(library, eq(library.id, mediaItem.libraryId))
            .where(inArray(mediaItem.id, shownDuplicates));

    return {
      checkedAt: now().toISOString(),
      titles,
      unmatched: listOf(
        [...unmatchedSeries.map((row) => ({ ...row, year: null })), ...unmatchedFilms].toSorted(
          (a, b) => a.title.localeCompare(b.title),
        ),
      ),
      noArtwork: listOf(noArtwork.toSorted((a, b) => a.title.localeCompare(b.title))),
      duplicate: {
        total: duplicated.size,
        items: duplicateRows
          .map((row) => ({ ...row, group: duplicated.get(row.id) ?? null }))
          .toSorted(
            (a, b) => (a.group ?? "").localeCompare(b.group ?? "") || a.path.localeCompare(b.path),
          ),
      },
      unreadable: listOf(
        unreadable
          .map(({ id, title, year, libraryId, libraryName, path }) => ({
            id,
            title,
            year,
            libraryId,
            libraryName,
            path,
          }))
          .toSorted((a, b) => a.title.localeCompare(b.title)),
      ),
      unreadableFiles: { total: files.length, items: files.slice(0, SHOWN) },
    };
  };

export { createLibraryHealthReader };
