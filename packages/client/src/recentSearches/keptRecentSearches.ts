import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { everyonesRecentSearches } from "@ValenceClient/recentSearches/everyonesRecentSearches";
import type { KeptRecentSearches } from "@ValenceClient/recentSearches/KeptRecentSearchesSchema";

/**
 * One profile's recent searches on this server, as this device holds them, with the changes the
 * server has yet to hear.
 *
 * @param profileId - Whose.
 * @returns The searches and what is waiting to be sent.
 */
const keptRecentSearches = (
  profileId: string,
): Pick<KeptRecentSearches, "searches" | "waiting"> => {
  const server = platformInUse().serverAddress();
  const found = everyonesRecentSearches().find(
    (one) => one.profileId === profileId && one.server === server,
  );

  return { searches: found?.searches ?? [], waiting: found?.waiting ?? [] };
};

export { keptRecentSearches };
