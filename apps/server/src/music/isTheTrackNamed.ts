import { and } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { mediaItem, musicArtist } from "@ValenceServer/db/Schema";
import { containsInsensitively } from "@ValenceDatabase/containsInsensitively";
import { likeLiterally } from "@ValenceDatabase/likeLiterally";

const QUOTES = /['‘’`´"“”]/g;

/**
 * A name as a pattern that matches it literally, but for its apostrophes and quotes, each of which
 * matches any one character, since services and tags write them straight or curly.
 *
 * @param name - The name.
 * @returns The pattern.
 */
const patternOf = (name: string): string => likeLiterally(name).replace(QUOTES, "_");

/**
 * A condition that holds for a song with this title, credited to this artist, whatever the case of
 * either and however their apostrophes are written — how a song named by another service, which
 * knows nothing of the library's ids, is found. The query joins each track to its credited artists
 * for it.
 *
 * @param title - The song's title.
 * @param artist - One artist it is credited to.
 * @returns The condition, on the media item and the artist being read.
 */
const isTheTrackNamed = (title: string, artist: string): SQL | undefined =>
  and(
    containsInsensitively(mediaItem.title, patternOf(title)),
    containsInsensitively(musicArtist.name, patternOf(artist)),
  );

export { isTheTrackNamed };
