import { useQuery } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { playbackQueries } from '@ValenceClient/query/playbackQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import type { OnScreen } from '@ValenceContracts/schemas/OnScreen';

/**
 * Who appears in the title playing and which songs play in it, where the profile watching wants to
 * be told and the server has found any.
 *
 * @param mediaId - The title.
 * @param isOffered - Whether this player can say it at all, which one playing a kept file cannot.
 * @returns What was found, or null where there is nothing to say.
 */
const useOnScreen = (mediaId: string, isOffered = true): OnScreen | null => {
  const canSay = useServerHas('playback.onScreen') === true;
  const watching = useQuery(profileQueries.watching());
  const isOn = isOffered && canSay && watching.data?.showsOnScreen === true;
  const found = useQuery({ ...playbackQueries.onScreen(mediaId), enabled: isOn });

  return !isOn ||
    found.data === undefined ||
    (found.data.people.length === 0 && found.data.songs.length === 0)
    ? null
    : found.data;
};

export { useOnScreen };
