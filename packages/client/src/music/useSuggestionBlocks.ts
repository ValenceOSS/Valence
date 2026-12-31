import { useQueryClient } from "@tanstack/react-query";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { useMusicPreferences } from "@ValenceClient/music/useMusicPreferences";

/**
 * The artists and genres this profile never wants suggested, and ways to add to them and take from
 * them. Each change remakes the mixes reaching beyond the library, so they are read again.
 *
 * @returns The blocked artists and genres, and ways to block and unblock one.
 */
const useSuggestionBlocks = () => {
  const cache = useQueryClient();
  const { preferences, change } = useMusicPreferences();
  const artists = preferences?.blockedArtists ?? [];
  const genres = preferences?.blockedGenres ?? [];

  const changed = async (wanted: Parameters<typeof change>[0]): Promise<boolean> => {
    const isKept = await change(wanted);

    if (isKept) {
      void cache.invalidateQueries({ queryKey: musicQueries.mixes().queryKey });
    }

    return isKept;
  };

  return {
    artists,
    genres,
    blockArtist: (name: string) => changed({ blockedArtists: [...artists, name] }),
    unblockArtist: (name: string) =>
      changed({ blockedArtists: artists.filter((one) => one !== name) }),
    blockGenre: (name: string) => changed({ blockedGenres: [...genres, name] }),
    unblockGenre: (name: string) =>
      changed({ blockedGenres: genres.filter((one) => one !== name) }),
  };
};

export { useSuggestionBlocks };
