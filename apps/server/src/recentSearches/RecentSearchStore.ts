import type { RecentSearch } from "@ValenceContracts/schemas/RecentSearch";

type RecentSearchStore = {
  list: (profileId: string) => Promise<RecentSearch[]>;
  remember: (profileId: string, words: string, searchedAt: Date) => Promise<void>;
  forget: (profileId: string, words: string) => Promise<void>;
  clear: (profileId: string) => Promise<void>;
};

export type { RecentSearchStore };
