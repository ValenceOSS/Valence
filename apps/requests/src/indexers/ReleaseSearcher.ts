import type { Release, ReleaseSearch } from '@ValenceContracts/schemas/Indexer';

type ReleaseSearcher = {
  id: string;
  name: string;
  priority: number;
  search: (search: ReleaseSearch) => Promise<Release[]>;
};

export type { ReleaseSearcher };
