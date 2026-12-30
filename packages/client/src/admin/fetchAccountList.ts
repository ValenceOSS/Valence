import { readFromServer } from '@ValenceClient/query/readFromServer';
import { AccountListSchema } from '@ValenceContracts/schemas/Account';
import type { AccountList } from '@ValenceContracts/schemas/Account';

/**
 * Everybody with an account on this server, with whether this server can email them their setup
 * links and which of them whoever is asking may not ban or delete — what the accounts page needs to
 * draw its list and offer its actions.
 *
 * @returns The accounts, whether setup links can be sent by email, and the ids of the accounts out
 *   of reach.
 */
const fetchAccountList = async (): Promise<AccountList> =>
  readFromServer('/api/admin/accounts', AccountListSchema);

export { fetchAccountList };
