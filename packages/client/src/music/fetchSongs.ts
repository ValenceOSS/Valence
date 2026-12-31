import { readFromServer } from "@ValenceClient/query/readFromServer";
import { MusicSongPageSchema } from "@ValenceContracts/schemas/MusicSongs";
import type { MusicSongPage } from "@ValenceContracts/schemas/MusicSongs";
import type { SongsWanted } from "@ValenceClient/music/SongsWanted";

/**
 * Reads a page of every song this profile may hear, in the order and narrowed the way asked.
 *
 * @param wanted - The order, and what to narrow the songs to.
 * @param offset - How many songs in the page starts.
 * @param limit - How many songs to read.
 * @returns The songs, with how many match in all and how long they last together.
 */
const fetchSongs = (wanted: SongsWanted, offset: number, limit: number): Promise<MusicSongPage> => {
  const asked = new URLSearchParams({
    sort: wanted.sort,
    order: wanted.order,
    offset: offset.toString(),
    limit: limit.toString(),
  });

  if (wanted.q.trim() !== "") {
    asked.set("q", wanted.q.trim());
  }

  if (wanted.genre !== null) {
    asked.set("genre", wanted.genre);
  }

  if (wanted.isLiked) {
    asked.set("liked", "true");
  }

  if (wanted.quality !== null) {
    asked.set("quality", wanted.quality);
  }

  return readFromServer(`/api/music/songs?${asked.toString()}`, MusicSongPageSchema);
};

export { fetchSongs };
