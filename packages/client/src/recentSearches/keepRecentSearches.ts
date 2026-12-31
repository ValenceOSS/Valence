import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { everyonesRecentSearches } from "@ValenceClient/recentSearches/everyonesRecentSearches";
import { RECENT_SEARCHES_STORED_AS } from "@ValenceClient/recentSearches/KeptRecentSearchesSchema";
import type { KeptRecentSearches } from "@ValenceClient/recentSearches/KeptRecentSearchesSchema";

/**
 * Writes one profile's recent searches on this server to this device.
 *
 * @param profileId - Whose.
 * @param kept - The searches and what is waiting to be sent.
 */
const keepRecentSearches = (
  profileId: string,
  kept: Pick<KeptRecentSearches, "searches" | "waiting">,
): void => {
  const server = platformInUse().serverAddress();
  const others = everyonesRecentSearches().filter(
    (one) => one.profileId !== profileId || one.server !== server,
  );

  platformInUse().store.write(
    RECENT_SEARCHES_STORED_AS,
    JSON.stringify([...others, { server, profileId, ...kept }]),
  );
};

export { keepRecentSearches };
