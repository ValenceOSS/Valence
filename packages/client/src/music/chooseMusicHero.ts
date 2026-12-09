import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MusicAlbum } from '@ValenceContracts/schemas/Music';
import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';
import type { MusicHero } from '@ValenceContracts/schemas/MusicPreferences';

type MusicHeroSources = {
  newest: readonly MusicAlbum[];
  played: readonly MusicAlbum[];
  charted: readonly CatalogueTitle[];
  released: readonly CatalogueTitle[];
  mixes: readonly MusicMixSummary[];
  requestedIds: ReadonlySet<string>;
  leavesOutRequests: boolean;
};

type MusicHeroPick =
  | { kind: 'album'; albumId: string; album: MusicAlbum | null; reason: MusicHero }
  | { kind: 'mix'; mix: MusicMixSummary; reason: MusicHero };

/**
 * The id of the first of some titles from beyond the library that the library holds.
 *
 * @param titles - The titles, in the order they lead in.
 * @returns The album's id in the library, or nothing where it holds none of them.
 */
const firstHeld = (titles: readonly CatalogueTitle[]): string | null =>
  titles.find(
    (title) =>
      title.kind === 'album' &&
      title.standing.status === 'library' &&
      title.standing.mediaId !== null,
  )?.standing.mediaId ?? null;

/**
 * What leads the music home, from the source the profile chose: the newest album in the library,
 * leaving out those that came of a request where that was asked; the album played last; the newest
 * record the library holds from the artists it follows; the most played album now that the library
 * holds; or the first mix made today. Where the source chosen has nothing, the newest album leads
 * instead, and where it was turned off nothing does.
 *
 * @param hero - The source chosen, or nothing for the usual one, the newest album.
 * @param sources - What there is to choose from.
 * @returns What leads, or nothing.
 */
const chooseMusicHero = (
  hero: MusicHero | null,
  sources: MusicHeroSources,
): MusicHeroPick | null => {
  if (hero === 'off') {
    return null;
  }

  const album = (albumId: string | null, reason: MusicHero): MusicHeroPick | null =>
    albumId === null
      ? null
      : {
          kind: 'album',
          albumId,
          album:
            [...sources.newest, ...sources.played].find((known) => known.id === albumId) ?? null,
          reason,
        };
  const newest =
    (sources.leavesOutRequests
      ? sources.newest.find((one) => !sources.requestedIds.has(one.id))
      : undefined) ?? sources.newest[0];
  const fallback = album(newest?.id ?? null, 'newest');
  const mix = sources.mixes[0];

  switch (hero) {
    case 'recentlyPlayed':
      return album(sources.played[0]?.id ?? null, 'recentlyPlayed') ?? fallback;
    case 'followedReleases':
      return album(firstHeld(sources.released), 'followedReleases') ?? fallback;
    case 'trending':
      return album(firstHeld(sources.charted), 'trending') ?? fallback;
    case 'featuredMix':
      return mix === undefined ? fallback : { kind: 'mix', mix, reason: 'featuredMix' };
    case 'newest':
    case null:
      return fallback;
  }
};

export type { MusicHeroPick, MusicHeroSources };

export { chooseMusicHero };
