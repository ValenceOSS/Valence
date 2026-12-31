import { platformInUse } from "@ValenceClient/platform/installPlatform";
import {
  EveryonesRecentSearchesSchema,
  RECENT_SEARCHES_STORED_AS,
} from "@ValenceClient/recentSearches/KeptRecentSearchesSchema";
import type { KeptRecentSearches } from "@ValenceClient/recentSearches/KeptRecentSearchesSchema";

/**
 * Everybody's recent searches as this device holds them, or nobody's where they cannot be read.
 *
 * @returns One entry for each profile on each server.
 */
const everyonesRecentSearches = (): KeptRecentSearches[] => {
  try {
    return EveryonesRecentSearchesSchema.parse(
      JSON.parse(platformInUse().store.read(RECENT_SEARCHES_STORED_AS) ?? "[]"),
    );
  } catch {
    return [];
  }
};

export { everyonesRecentSearches };
