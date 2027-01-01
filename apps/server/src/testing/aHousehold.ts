import { library, mediaItem, user, viewerProfile } from "@ValenceServer/db/Schema";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

/**
 * A migrated database holding one account with two profiles, Pat and Sam, a film library with one
 * film in it and an empty music library, so a store can be tried against the rows it refers to.
 *
 * @returns The database, and Pat watching as an administrator.
 */
const aHousehold = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "account", name: "Pat", email: "pat@example.test" });
  await db.insert(viewerProfile).values([
    { id: "pat", userId: "account", name: "Pat", colour: "pink" },
    { id: "sam", userId: "account", name: "Sam", colour: "blue" },
  ]);
  await db.insert(library).values([
    { id: "films", name: "Films", kind: "movies", path: "/films" },
    { id: "music", name: "Music", kind: "music", path: "/music" },
  ]);
  await db
    .insert(mediaItem)
    .values({ ...aMediaItemRow("film", "films"), path: "/films/film.mkv", title: "A Film" });

  const viewer = {
    kind: "account",
    accountId: "account",
    profileId: "pat",
    isAdministrator: true,
  } satisfies Viewer;

  return { db, viewer };
};

export { aHousehold };
