import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';

type AMissingEpisodeProps = {
  at: number;
  title: string | null;
  stillUrl: string | null;
  airs: string;
  onTheWay?: EpisodeOnTheWay['state'] | null;
};

export type { AMissingEpisodeProps };
