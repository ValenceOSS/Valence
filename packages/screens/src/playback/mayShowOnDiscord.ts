import type { DiscordPresence } from '@ValenceContracts/schemas/DiscordPresence';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';

type ShownOnDiscord = {
  kind: 'film' | 'episode' | 'track';
  libraryId?: string;
  libraryKind?: LibraryKind | null;
  isPlaying: boolean;
};

/**
 * Whether something playing may appear on Discord, by the profile's own settings: films, shows,
 * anime and music each have a switch, a library can be kept private, and a pause can be left off.
 * Anything from an anime library goes by the anime switch, film or episode alike, and that switch
 * follows the one for shows until it is set, since anime was once counted among them.
 *
 * Whether the profile shows anything at all, and whether this is the desktop app, are asked
 * separately, because the settings page asks this to draw its preview while nothing is playing.
 *
 * @param playing - What is playing, which library it is in where that is known, and whether it is
 *   playing or paused.
 * @param settings - The profile's Discord settings.
 * @returns Whether it may be shown.
 */
const mayShowOnDiscord = (
  { kind, libraryId, libraryKind = null, isPlaying }: ShownOnDiscord,
  settings: DiscordPresence,
): boolean => {
  const isShared =
    kind === 'track'
      ? settings.sharesMusic
      : libraryKind === 'anime'
        ? (settings.sharesAnime ?? settings.sharesShows)
        : kind === 'film'
          ? settings.sharesFilms
          : settings.sharesShows;
  const isKeptPrivate = libraryId !== undefined && settings.hiddenLibraryIds.includes(libraryId);

  return isShared && !isKeptPrivate && (isPlaying || settings.showsWhilePaused);
};

export type { ShownOnDiscord };

export { mayShowOnDiscord };
