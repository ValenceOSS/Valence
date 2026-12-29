import { t } from '@ValenceI18n/t';
import type { PersonCredit } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Says how somebody is credited on a title, leaving out what the catalogue does not know.
 *
 * @param credit - The credit.
 * @returns The line under its title, or nothing where the catalogue gives neither.
 */
const describeCredit = (credit: PersonCredit): string | undefined => {
  const episodes =
    credit.kind !== 'series' || credit.episodeCount === null
      ? null
      : t('common.count.episodes', { count: credit.episodeCount });

  if (credit.role === null) {
    return episodes ?? undefined;
  }

  return episodes === null
    ? t('screens.personDialog.asRole', { role: credit.role })
    : t('screens.personDialog.creditEpisodes', { episodes, role: credit.role });
};

export { describeCredit };
