import type { MusicSourceKind, MusicSources } from '@ValenceContracts/schemas/MusicSources';

/**
 * Narrows an order of kinds of source to those with an indexer turned on, keeping the whole order
 * where none has one, so a search is still made and says that no indexer is turned on.
 *
 * @param order - The kinds of source, first searched first.
 * @param on - The kinds of source with an indexer turned on.
 * @returns The order without the kinds nothing can be searched on.
 */
const narrowed = (
  order: readonly MusicSourceKind[],
  on: readonly MusicSourceKind[],
): MusicSourceKind[] => {
  const kept = order.filter((kind) => on.includes(kind));

  return kept.length === 0 ? [...order] : kept;
};

/**
 * The order music is searched in, without a kind of source no indexer is turned on for, so a song
 * or an album is not searched for, and the search noted, among indexers there are none of.
 *
 * @param sources - The order the administrator set.
 * @param on - The kinds of source with an indexer turned on.
 * @returns The order, narrowed to the kinds that can be searched.
 */
const onlySourcesOn = (sources: MusicSources, on: readonly MusicSourceKind[]): MusicSources => ({
  songs: narrowed(sources.songs, on),
  albums: sources.albums === null ? null : narrowed(sources.albums, on),
});

export { onlySourcesOn };
