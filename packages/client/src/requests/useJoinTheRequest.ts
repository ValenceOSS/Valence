import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { joinMediaRequest } from '@ValenceClient/requests/fetchMediaRequests';
import { say } from '@ValenceI18n/say';

/**
 * Adds whoever is looking to a request somebody else made, and reads the requests again once it
 * has, so everything showing them knows they want it too.
 *
 * @returns Whether a join is under way, and how to join, which answers why it did not work, or
 *   nothing where it did.
 */
const useJoinTheRequest = (): {
  isJoining: boolean;
  join: (requestId: string) => Promise<string | null>;
} => {
  const cache = useQueryClient();
  const [isJoining, setIsJoining] = useState(false);

  const join = async (requestId: string): Promise<string | null> => {
    setIsJoining(true);

    try {
      const sent = await joinMediaRequest(requestId);

      await cache.invalidateQueries({ queryKey: requestsQueries.key });

      return (
        sent.refusal?.message ??
        (sent.value === null ? say('common.thatCouldNotBeRequested') : null)
      );
    } catch {
      return say('common.thatCouldNotBeRequested');
    } finally {
      setIsJoining(false);
    }
  };

  return { isJoining, join };
};

export { useJoinTheRequest };
