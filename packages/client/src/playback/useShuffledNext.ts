import { useEffect, useState } from 'react';
import { randomEpisode } from '@ValenceCore/functions/randomEpisode';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

type Shuffled = { played: readonly string[]; after: string | null; next: MediaSummary | null };

const NOT_SHUFFLED: Shuffled = { played: [], after: null, next: null };

/**
 * Picks what follows while a programme is shuffled: an episode not yet played in this shuffle, picked
 * once for each episode so the offer of it holds still unless the programme no longer has it, and
 * nothing once every episode has had its turn. Turning shuffle off forgets the shuffle, so turning it on again starts a new one with the
 * episode on now counted as played.
 *
 * @param shuffling - Whether shuffle is on, the episode on now, the programme's episodes, and what
 *   was already played in this shuffle by a player that came before, for a player drawn afresh for
 *   each episode.
 * @returns The episode to play next, or null where shuffle is off or nothing is left, and every
 *   episode played in this shuffle, the one on now among them, to hand on to the next player.
 */
const useShuffledNext = ({
  isOn,
  playingId,
  episodes,
  playedBefore = NOT_SHUFFLED.played,
}: {
  isOn: boolean;
  playingId: string | null;
  episodes: readonly MediaSummary[];
  playedBefore?: readonly string[];
}): { next: MediaSummary | null; played: readonly string[] } => {
  const [shuffled, setShuffled] = useState<Shuffled>({ ...NOT_SHUFFLED, played: playedBefore });

  useEffect(() => {
    if (!isOn) {
      setShuffled(NOT_SHUFFLED);

      return;
    }

    if (playingId === null) {
      return;
    }

    setShuffled((was) => {
      const played = was.played.includes(playingId) ? was.played : [...was.played, playingId];
      const isSame = was.after === playingId && played === was.played;

      const offered = was.next?.id ?? null;
      const isStillThere = offered !== null && episodes.some((episode) => episode.id === offered);

      if (isSame && isStillThere) {
        return was;
      }

      const next = randomEpisode(episodes, new Set(played));

      return isSame && next === null && offered === null ? was : { played, after: playingId, next };
    });
  }, [isOn, playingId, episodes]);

  return {
    next: isOn && shuffled.after === playingId ? shuffled.next : null,
    played: isOn ? shuffled.played : NOT_SHUFFLED.played,
  };
};

export { useShuffledNext };
