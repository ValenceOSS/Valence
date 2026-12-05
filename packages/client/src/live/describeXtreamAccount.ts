import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import type { XtreamAccount } from '@ValenceContracts/schemas/LiveTv';

/**
 * A day as the account line reads it, such as 3 Jan 2027.
 *
 * @param at - The moment.
 * @returns The day.
 */
const dayOf = (at: string): string =>
  new Date(at).toLocaleDateString(undefined, { dateStyle: 'medium' });

/**
 * An Xtream account as the list of live TV sources describes it: whether it is active, when it runs
 * out or ran out, and how many streams it may have open at once, or, where the provider said, how
 * many of those are in use.
 *
 * @param account - The account as the provider last described it.
 * @returns The description.
 */
const describeXtreamAccount = (account: XtreamAccount): string => {
  const { status, expiresAt, maxConnections } = account;
  let state: string;

  if (status === 'active') {
    state =
      expiresAt === null
        ? say('client.live.describeXtreamAccount.active')
        : say('client.live.describeXtreamAccount.activeUntilDate', { date: dayOf(expiresAt) });
  } else if (status === 'expired') {
    state =
      expiresAt === null
        ? say('client.live.describeXtreamAccount.expired')
        : say('client.live.describeXtreamAccount.expiredOnDate', { date: dayOf(expiresAt) });
  } else {
    state =
      status === 'disabled'
        ? say('client.live.describeXtreamAccount.disabled')
        : say('client.live.describeXtreamAccount.unknown');
  }

  if (maxConnections === null || maxConnections === 0) {
    return state;
  }

  return account.activeConnections === null
    ? `${state} · ${sayCount('client.live.describeXtreamAccount.count.streamsAtOnce', maxConnections)}`
    : `${state} · ${sayCount(
        'client.live.describeXtreamAccount.count.streamsInUse',
        maxConnections,
        {
          inUse: account.activeConnections,
        },
      )}`;
};

export { describeXtreamAccount };
