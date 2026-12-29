import { t } from '@ValenceI18n/t';

/**
 * What a season is called where the catalogue gives it no name of its own.
 *
 * @param seasonNumber - The season, or nothing for episodes given no season.
 * @returns Its name.
 */
const nameOfSeason = (seasonNumber: number | null): string => {
  if (seasonNumber === null) {
    return t('common.episodes');
  }

  return seasonNumber === 0
    ? t('common.specials')
    : t('common.seasonSeasonNumber', { seasonNumber });
};

export { nameOfSeason };
