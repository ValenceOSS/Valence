import type { RecentSearch } from "@ValenceContracts/schemas/RecentSearch";

type TheRecentSearchesProps = {
  searches: readonly RecentSearch[];
  onChoose: (words: string) => void;
  onForget: (words: string) => void;
  onClear: () => void;
};

export type { TheRecentSearchesProps };
