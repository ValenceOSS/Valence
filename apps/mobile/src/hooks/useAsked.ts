import { useQuery } from '@tanstack/react-query';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { useMe } from '@ValenceClient/requests/useMe';
import { isAskedFor } from '@ValenceContracts/functions/isAskedFor';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

const NOBODY: readonly ViewerProfile[] = [];

/**
 * Everything asked for, newest first, with how far along what is downloading has got, who is
 * looking, and the faces of everybody in the household, read once for whichever list draws them.
 *
 * @returns The requests, their progress, who is looking, everybody's faces, and whether the
 *   requests are still being read or could not be.
 */
const useAsked = () => {
  const requests = useQuery(requestsQueries.mediaRequests());
  const me = useMe();
  const everyone = useQuery(profileQueries.everyone());
  const mine = (requests.data ?? []).filter(isAskedFor);
  const progress = useQuery(
    requestsQueries.requestProgress(mine.some((request) => request.state === 'downloading')),
  );

  return {
    mine,
    progress: progress.data ?? [],
    me,
    faces: everyone.data ?? NOBODY,
    isPending: requests.isPending,
    isError: requests.isError,
  };
};

export { useAsked };
