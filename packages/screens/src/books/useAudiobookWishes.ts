import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { say as toast } from '@ValenceLabs/core/components/Toast/say';
import { followAudiobooks, hideAudiobooks } from '@ValenceClient/books/fetchAudiobookPreferences';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import type {
  AudiobookFollow,
  AudiobookHidden,
} from '@ValenceContracts/schemas/AudiobookPreferences';
import { say } from '@ValenceI18n/say';

/**
 * What somebody has said about the audiobooks suggested to them — the series and authors they
 * follow and what they do not want suggested — and ways to change it, each of which draws the
 * suggestions again.
 *
 * @returns The wishes, and how to change them.
 */
const useAudiobookWishes = () => {
  const cache = useQueryClient();
  const asked = useQuery(bookQueries.discoverPreferences());
  const follows = asked.data?.follows ?? [];
  const hidden = asked.data?.hidden ?? [];

  const after = useCallback(
    (isSaved: boolean, done: string) => {
      if (!isSaved) {
        toast(say('common.thatCouldNotBeSavedTryAgain'));

        return;
      }

      toast(done);
      void cache.invalidateQueries({ queryKey: [...bookQueries.key, 'discover'] });
    },
    [cache],
  );

  const isFollowing = (kind: AudiobookFollow['kind'], key: string) =>
    follows.some((one) => one.kind === kind && one.key === key);

  const follow = useCallback(
    (wanted: AudiobookFollow, isFollowed: boolean) => {
      void followAudiobooks(wanted, isFollowed).then((isSaved) => {
        after(
          isSaved,
          isFollowed
            ? say('screens.audiobookDiscover.nowFollowingName', { name: wanted.name })
            : say('screens.audiobookDiscover.noLongerFollowingName', { name: wanted.name }),
        );
      });
    },
    [after],
  );

  const hide = useCallback(
    (unwanted: AudiobookHidden, isHidden: boolean) => {
      void hideAudiobooks(unwanted, isHidden).then((isSaved) => {
        after(
          isSaved,
          isHidden
            ? say('screens.audiobookDiscover.wontSuggestName', { name: unwanted.name })
            : say('screens.audiobookDiscover.willSuggestNameAgain', { name: unwanted.name }),
        );
      });
    },
    [after],
  );

  return { follows, hidden, isFollowing, follow, hide };
};

export { useAudiobookWishes };
