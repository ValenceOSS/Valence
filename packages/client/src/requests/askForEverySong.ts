import { askForSong } from '@ValenceClient/requests/askForSong';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type EverySongAsked = {
  asked: number;
  refused: number;
  notAlone: PlaylistMissingSong[];
};

/**
 * Asks for each of a set of songs on its own, one after another as a person asking for each would,
 * saying how far it has got as it goes.
 *
 * @param songs - The songs, as they were named.
 * @param onProgress - Told how many have been asked about so far.
 * @returns How many were asked for and refused, and the songs that cannot be found on their own, so
 *   their albums can be offered instead; it never fails, so whatever is waiting is always let go.
 */
const askForEverySong = async (
  songs: readonly PlaylistMissingSong[],
  onProgress: (done: number) => void = () => undefined,
): Promise<EverySongAsked> => {
  const outcome: EverySongAsked = { asked: 0, refused: 0, notAlone: [] };
  let done = 0;

  for (const song of songs) {
    const asked = await askForSong(song).catch(() => null);

    if (asked?.kind === 'asked') {
      outcome.asked += 1;
    } else if (asked?.kind === 'notAlone') {
      outcome.notAlone.push(song);
    } else {
      outcome.refused += 1;
    }

    done += 1;
    onProgress(done);
  }

  return outcome;
};

export type { EverySongAsked };

export { askForEverySong };
