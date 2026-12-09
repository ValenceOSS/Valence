import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * How far one episode of a series is on its way, where somebody asked for it.
 *
 * @param onTheWay - The series' episodes on their way.
 * @param season - The episode's season.
 * @param episode - The episode's number in it.
 * @returns How far it has got, or nothing where it is not on its way.
 */
const episodeOnTheWayOf = (
  onTheWay: readonly EpisodeOnTheWay[],
  season: number | null,
  episode: number,
): EpisodeOnTheWay['state'] | null =>
  season === null
    ? null
    : (onTheWay.find((one) => one.season === season && one.episode === episode)?.state ?? null);

export { episodeOnTheWayOf };
