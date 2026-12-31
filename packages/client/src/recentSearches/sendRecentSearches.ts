import { keepRecentSearches } from "@ValenceClient/recentSearches/keepRecentSearches";
import { keptRecentSearches } from "@ValenceClient/recentSearches/keptRecentSearches";
import { sendRecentSearchChange } from "@ValenceClient/recentSearches/sendRecentSearchChange";

const underWay = new Map<string, Promise<void>>();

/**
 * Sends one profile's waiting changes in the order they were made, stopping at the first the server
 * does not hear so it is tried again later.
 *
 * @param profileId - Whose.
 */
const sendWaiting = async (profileId: string): Promise<void> => {
  const [next] = keptRecentSearches(profileId).waiting;

  if (next === undefined || !(await sendRecentSearchChange(next))) {
    return;
  }

  const kept = keptRecentSearches(profileId);
  const sent = JSON.stringify(next);

  keepRecentSearches(profileId, {
    searches: kept.searches,
    waiting: kept.waiting.filter((one) => JSON.stringify(one) !== sent),
  });

  await sendWaiting(profileId);
};

/**
 * Tells the server what was changed while it could not be told, one change at a time and never
 * twice at once.
 *
 * @param profileId - Whose, who must be the profile watching, since the server takes it from the
 *   session.
 * @returns Once everything that can be sent has been.
 */
const sendRecentSearches = (profileId: string): Promise<void> => {
  const already = underWay.get(profileId);

  if (already !== undefined) {
    return already.then(() => sendRecentSearches(profileId));
  }

  const sending = sendWaiting(profileId).finally(() => {
    underWay.delete(profileId);
  });

  underWay.set(profileId, sending);

  return sending;
};

export { sendRecentSearches };
