import type { ReactNode } from "react";
import type { RecentSearch } from "@ValenceContracts/schemas/RecentSearch";

type RecentSearchesProps = {
  children: ReactNode;
  searches: readonly RecentSearch[];
  isFieldEmpty: boolean;
  onChoose: (words: string) => void;
  onForget: (words: string) => void;
  onClear: () => void;
};

export type { RecentSearchesProps };
