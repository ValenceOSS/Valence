import type { SmartRuleKind } from '@ValenceClient/smart/SmartDraft';
import { t } from '@ValenceI18n/t';

/**
 * What a kind of smart rule is called in the rule editor.
 *
 * @param kind - The kind of rule.
 * @returns Its name.
 */
const nameSmartRuleKind = (kind: SmartRuleKind): string => {
  switch (kind) {
    case 'liked':
      return t('screens.smartRules.liked');
    case 'followedArtist':
      return t('screens.smartRules.byAnArtistYouFollow');
    case 'genre':
      return t('common.genre');
    case 'released':
      return t('common.released');
    case 'plays':
      return t('screens.smartRules.timesPlayed');
    case 'lastPlayed':
      return t('screens.smartRules.lastPlayed');
    case 'added':
      return t('common.added');
    case 'runtime':
      return t('server.webhooks.discordEmbedFor.runtime');
    case 'watched':
      return t('common.watched');
    case 'rating':
      return t('common.rating');
    case 'yourStars':
      return t('screens.smartRules.yourStars');
    case 'library':
      return t('common.library');
    case 'ageRating':
      return t('screens.smartRules.ageRating');
  }
};

export { nameSmartRuleKind };
