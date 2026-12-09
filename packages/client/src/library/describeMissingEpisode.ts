import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';
import { nameEpisodeOnTheWay } from '@ValenceClient/requests/nameEpisodeOnTheWay';
import { say } from '@ValenceI18n/say';

/**
 * What an episode a library is missing says beneath its name: that it is not in any library, or,
 * once somebody has asked for it, how far it has got, each with when it aired where that is known.
 *
 * @param airs - When it aired or airs, in words, or nothing where the catalogue does not date it.
 * @param onTheWay - How far it has got, where somebody asked for it.
 * @returns The line.
 */
const describeMissingEpisode = (
  airs: string,
  onTheWay: EpisodeOnTheWay['state'] | null,
): string => {
  if (airs === '') {
    return onTheWay === null ? say('common.notInTheLibrary') : nameEpisodeOnTheWay(onTheWay);
  }

  switch (onTheWay) {
    case null:
      return say('common.notInThisLibraryAirs', { airs });
    case 'awaitingApproval':
      return say('client.library.describeMissingEpisode.waitingForApprovalAirs', { airs });
    case 'requested':
      return say('client.library.describeMissingEpisode.requestedAirs', { airs });
    case 'downloading':
      return say('client.library.describeMissingEpisode.downloadingAirs', { airs });
  }
};

export { describeMissingEpisode };
