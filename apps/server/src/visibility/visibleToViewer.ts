import { and, not, notInArray } from "drizzle-orm";
import { mediaItem } from "@ValenceServer/db/Schema";
import type { SQL } from "drizzle-orm";
import { hiddenByViewer } from "@ValenceServer/visibility/hiddenByViewer";
import { reachableByViewer } from "@ValenceServer/visibility/reachableByViewer";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { fromLinkedServersOnly } from "@ValenceServer/visibility/fromLinkedServersOnly";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import { notStreamed } from "@ValenceServer/visibility/notStreamed";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

/**
 * What a viewer should be shown: everything their account may reach, less whatever they have hidden
 * and whatever sits in a library locked to them until they unlock it. Nobody, not even the server
 * itself or a linked one, is shown an item whose file has gone missing.
 *
 * This is the condition every list of media passes through, and the reason there is one of it. Three
 * separate features want to remove items from every surface that returns content, and a condition
 * repeated in a dozen query builders is a condition missing from the thirteenth.
 *
 * Enforcement and preference are combined here and nowhere else, which is what keeps them from being
 * confused for one another everywhere else. The gate on reaching a single item by its address asks
 * only the enforcement half, so a hidden item still answers when somebody follows a link to it,
 * while a forbidden one does not. What comes from a server this one is no longer linked with is shown
 * to nobody but the server itself, until they link again. A film played straight from a source is
 * in nobody's library, so it is left out unless the list is of somebody's own viewing and asks for
 * it. What somebody hid is left in where a list asks for only the enforcement half, as a plugin's
 * reads do.
 *
 * @param db - The database the subqueries are built against.
 * @param viewer - Who is asking.
 * @returns The condition, or nothing where this viewer is restricted in no way at all.
 */
const visibleToViewer = (
  db: AnyValenceDatabase,
  viewer: Viewer,
  {
    includesStreamed = false,
    includesHidden = false,
  }: { includesStreamed?: boolean; includesHidden?: boolean } = {},
): SQL | undefined => {
  const hiding = includesHidden ? undefined : hiddenByViewer(db, viewer);

  const locked = viewer.kind === "account" ? (viewer.lockedLibraries ?? []) : [];

  return and(
    isStillThere(),
    includesStreamed ? undefined : notStreamed(db, "item"),
    viewer.kind === "server" ? undefined : fromLinkedServersOnly(db, "item"),
    reachableByViewer(db, viewer),
    hiding === undefined ? undefined : not(hiding),
    locked.length === 0 ? undefined : notInArray(mediaItem.libraryId, [...locked]),
  );
};

export { visibleToViewer };
