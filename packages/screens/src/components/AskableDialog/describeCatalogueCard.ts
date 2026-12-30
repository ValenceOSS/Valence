import { IN_LIBRARY_BADGE } from '@ValenceScreens/library/IN_LIBRARY_BADGE';
import { STATUS_BADGE_TONES } from '@ValenceScreens/requests/STATUS_BADGE_TONES';
import { describeStanding } from '@ValenceClient/requests/describeStanding';
import type { RailCardBadge } from '@ValenceScreens/components/RailCard/RailCard.types';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Says how a title to ask for is drawn on a card: how far its request has got, or that it is already
 * in the library, as a badge. What kind of thing it is goes unsaid, the shelf it is on saying so, and
 * being on a linked server is the server's own mark, from `useStandingOrigin`, rather than words.
 *
 * @param title - The title.
 * @returns The badges.
 */
const describeCatalogueCard = (title: CatalogueTitle): { badges: RailCardBadge[] } => {
  if (title.standing.status === 'library') {
    return { badges: [{ label: IN_LIBRARY_BADGE.label, tone: IN_LIBRARY_BADGE.tone }] };
  }

  const standing = title.standing.status === 'linked' ? null : describeStanding(title.standing);

  return {
    badges:
      standing === null ? [] : [{ label: standing.label, tone: STATUS_BADGE_TONES[standing.tone] }],
  };
};

export { describeCatalogueCard };
