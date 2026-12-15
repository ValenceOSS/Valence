import { useCallback } from 'react';
import { notify } from '@ValenceUI/notify';
import { editAccount } from '@ValenceClient/admin/fetchAccounts';

type AccountEdit = {
  name?: string;
  username?: string;
  email?: string | null;
  discordId?: string | null;
};

/**
 * Sends one change to an account's name, username, address or Discord ID the moment it is settled,
 * saying why where the server would not keep it.
 *
 * @param accountId - The account.
 * @param onKept - Told once a change was kept, so the account is read again.
 * @returns Sends a change, answering whether it was kept.
 */
const useAccountEdit = (
  accountId: string,
  onKept: () => void,
): ((changes: AccountEdit) => Promise<boolean>) =>
  useCallback(
    async (changes: AccountEdit) => {
      const refused = await editAccount(accountId, changes);

      if (refused !== null) {
        notify.failed(refused.message);

        return false;
      }

      onKept();

      return true;
    },
    [accountId, onKept],
  );

export { useAccountEdit };
