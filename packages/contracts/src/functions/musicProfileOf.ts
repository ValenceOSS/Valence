import type { QualityProfile } from '@ValenceContracts/schemas/QualityProfile';

/**
 * The one quality profile music is fetched at, since nobody is asked which quality they want for
 * music: the music profile marked to always be used, else the one marked for when no quality is
 * chosen, else the first.
 *
 * @param profiles - Every profile, in their order.
 * @returns The music profile, or nothing where there is none.
 */
const musicProfileOf = (profiles: readonly QualityProfile[]): QualityProfile | null => {
  const music = profiles.filter((profile) => profile.kind === 'music');

  return (
    music.find((profile) => profile.isDefault) ??
    music.find((profile) => profile.isFallback) ??
    music[0] ??
    null
  );
};

export { musicProfileOf };
