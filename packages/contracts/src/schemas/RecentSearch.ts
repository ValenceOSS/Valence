import { z } from "zod";

const RECENT_SEARCH_LONGEST = 200;

const RecentSearchWordsSchema = z.string().trim().min(1).max(RECENT_SEARCH_LONGEST);

const RecentSearchSchema = z.object({
  words: RecentSearchWordsSchema,
  searchedAt: z.string().datetime(),
});

const RecentSearchListSchema = z.object({ searches: z.array(RecentSearchSchema) });

const RememberSearchSchema = z.object({
  words: RecentSearchWordsSchema,
  searchedAt: z.string().datetime().optional(),
});

const ForgetSearchSchema = z.object({ words: RecentSearchWordsSchema });

type RecentSearch = z.infer<typeof RecentSearchSchema>;

export type { RecentSearch };

export {
  ForgetSearchSchema,
  RECENT_SEARCH_LONGEST,
  RecentSearchListSchema,
  RecentSearchSchema,
  RememberSearchSchema,
};
