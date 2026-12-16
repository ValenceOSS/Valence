import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';

type ProfilesChange = Omit<Parameters<typeof changeProfiles>[0], 'accountId'>;

/**
 * Makes a change to an account's profiles as its owner, reading them afresh once it is made.
 *
 * @param accountId - The account, where an administrator changes somebody else's, or nothing for
 *   the account signed in.
 * @returns A way to make a change, which says why it was refused, or null where it was made.
 */
const useManageProfiles = (
  accountId?: string,
): ((change: ProfilesChange) => Promise<string | null>) => {
  const cache = useQueryClient();

  return useCallback(
    async (change: ProfilesChange) => {
      const refused = await changeProfiles({
        ...change,
        ...(accountId === undefined ? {} : { accountId }),
      });

      if (refused === null) {
        await cache.invalidateQueries({ queryKey: profileQueries.key });
        await cache.invalidateQueries({ queryKey: sessionQueries.key });
      }

      return refused;
    },
    [cache, accountId],
  );
};

export { useManageProfiles };
