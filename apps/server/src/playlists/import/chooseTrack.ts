import { leadArtist } from "@ValenceServer/playlists/import/leadArtist";
import { normaliseSongName } from "@ValenceServer/playlists/import/normaliseSongName";
import type { ImportedSong } from "@ValenceServer/playlists/import/ImportedSong";

type TrackFound = {
  id: string;
  title: string;
  artist: string;
  album: string | null;
};

/**
 * Chooses the library's copy of a song from the tracks a search found: the same title and lead
 * artist once both are brought down to what two copies agree on, and the same album where there is
 * one to choose by.
 *
 * @param song - The song wanted.
 * @param found - The tracks found.
 * @returns The track's id, or null where none is it.
 */
const chooseTrack = (song: ImportedSong, found: readonly TrackFound[]): string | null => {
  const title = normaliseSongName(song.title);
  const artist = normaliseSongName(leadArtist(song.artist));
  const album = song.album === null ? null : normaliseSongName(song.album);
  const candidates = found.filter(
    (track) =>
      normaliseSongName(track.title) === title &&
      normaliseSongName(leadArtist(track.artist)) === artist,
  );

  return (
    candidates.find((track) => album !== null && normaliseSongName(track.album ?? "") === album)
      ?.id ??
    candidates[0]?.id ??
    null
  );
};

export type { TrackFound };

export { chooseTrack };
