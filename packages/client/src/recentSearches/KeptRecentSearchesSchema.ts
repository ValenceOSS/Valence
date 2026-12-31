import { z } from "zod";
import { RecentSearchSchema } from "@ValenceContracts/schemas/RecentSearch";
import { RecentSearchChangeSchema } from "@ValenceClient/recentSearches/RecentSearchChangeSchema";

const KeptRecentSearchesSchema = z.object({
  server: z.string().nullable(),
  profileId: z.string(),
  searches: z.array(RecentSearchSchema),
  waiting: z.array(RecentSearchChangeSchema),
});

const EveryonesRecentSearchesSchema = z.array(KeptRecentSearchesSchema);

const RECENT_SEARCHES_STORED_AS = "valence.recentSearches";

type KeptRecentSearches = z.infer<typeof KeptRecentSearchesSchema>;

export type { KeptRecentSearches };

export { EveryonesRecentSearchesSchema, RECENT_SEARCHES_STORED_AS };
