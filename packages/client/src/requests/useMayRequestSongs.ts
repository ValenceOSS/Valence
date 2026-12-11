import { useQuery } from '@tanstack/react-query';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';

/**
 * Whether somebody may ask for a single song: they may ask for music, and the server has a library
 * that takes songs and a source that can fetch one on its own. A server too old to say never does.
 *
 * @returns Whether they may.
 */
const useMayRequestSongs = (): boolean => {
  const { may } = useWhatIMayDo();
  const requesting = useQuery(requestsQueries.availability());

  return (
    may('requests.askMusic') &&
    requesting.data?.isEnabled === true &&
    requesting.data.songs === true
  );
};

export { useMayRequestSongs };
