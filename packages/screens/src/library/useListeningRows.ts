import { useFreshMixes } from '@ValenceClient/music/useFreshMixes';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { stillListening } from '@ValenceClient/books/stillListening';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { useStockedKinds } from '@ValenceClient/library/useStockedKinds';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { homeQueries } from '@ValenceClient/query/homeQueries';
import type { ListeningRow } from '@ValenceScreens/library/LISTENING_ROWS';

const MADE_FOR_THEM: ReadonlySet<string> = new Set(['daily', 'onRepeat', 'rediscover']);

/**
 * Which rows of things to hear the front page has something for, in the order they stand: the
 * audiobooks somebody is partway through, the mixes made for them, the records they played lately,
 * the newest records, and radio stations. A server with no music asks nothing about music and shows
 * no radio, which is heard from the music section, and one with no audiobooks asks nothing about
 * books. A section the profile left off its home page is treated as one the server does not have,
 * and neither shows until the server has said what is left off, unless it cannot say.
 *
 * @returns The rows, once what each holds is known.
 */
const useListeningRows = (): ListeningRow[] => {
  const stock = useStockedKinds();
  const canLeaveOut = useServerHas('home.leavesOutSections');
  const preferences = useQuery(homeQueries.preferences(canLeaveOut === true));
  const leftOut =
    canLeaveOut === false || preferences.isError ? [] : (preferences.data?.leftOutSections ?? null);
  const hasMusic = stock?.music === true && leftOut !== null && !leftOut.includes('music');
  const hasAudiobooks =
    stock?.audiobooks === true && leftOut !== null && !leftOut.includes('audiobooks');
  const listening = useQuery({ ...bookQueries.listening(), enabled: hasAudiobooks });
  const mixes = useQuery({ ...musicQueries.mixes(), enabled: hasMusic });

  useFreshMixes();
  const played = useQuery({ ...musicQueries.recentlyPlayed(), enabled: hasMusic });
  const recent = useQuery({ ...musicQueries.albums('recent'), enabled: hasMusic });

  return useMemo(
    () => [
      ...(hasAudiobooks && stillListening(listening.data ?? []).length > 0
        ? (['audiobooks'] as const)
        : []),
      ...(hasAudiobooks && (listening.data ?? []).length > 0 ? (['nextInSeries'] as const) : []),
      ...(hasMusic && (mixes.data ?? []).some((mix) => MADE_FOR_THEM.has(mix.kind))
        ? (['madeForYou'] as const)
        : []),
      ...(hasMusic && (played.data ?? []).length > 0 ? (['played'] as const) : []),
      ...(hasMusic && (recent.data ?? []).length > 0 ? (['newMusic'] as const) : []),
      ...(hasMusic ? (['radio'] as const) : []),
    ],
    [hasAudiobooks, hasMusic, listening.data, mixes.data, played.data, recent.data],
  );
};

export { useListeningRows };
