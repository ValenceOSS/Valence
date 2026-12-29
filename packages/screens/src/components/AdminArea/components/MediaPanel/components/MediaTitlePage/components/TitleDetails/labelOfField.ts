import type { TitleField, TitleSubjectKind } from '@ValenceContracts/schemas/TitleEdit';
import { t } from '@ValenceI18n/t';

/**
 * Names a field of a title's metadata the way the title page labels it, which for a date depends
 * on what kind of title it is.
 *
 * @param field - The field.
 * @param kind - The kind of title.
 * @returns The label.
 */
const labelOfField = (field: TitleField, kind: TitleSubjectKind): string => {
  switch (field) {
    case 'title':
      return kind === 'season' ? t('common.name') : t('common.title');
    case 'sortTitle':
      return t('screens.adminArea.titleDetails.sortTitle');
    case 'originalTitle':
      return t('screens.adminArea.titleDetails.originalTitle');
    case 'tagline':
      return t('screens.adminArea.titleDetails.tagline');
    case 'overview':
      return t('screens.adminArea.adminSections.overview');
    case 'addedAt':
      return t('screens.adminArea.titleDetails.dateAdded');
    case 'releaseDate':
      return kind === 'film'
        ? t('common.releaseDate')
        : kind === 'show'
          ? t('screens.adminArea.titleDetails.firstAired')
          : t('screens.adminArea.titleDetails.airDate');
    case 'status':
      return t('common.status');
    case 'genres':
      return t('common.genres');
    case 'tags':
      return t('screens.adminArea.titleDetails.tags');
    case 'studios':
      return t('screens.requestsPage.studiosRail.studios');
    case 'networks':
      return t('screens.adminArea.titleDetails.networks');
    case 'certifications':
      return t('screens.adminArea.titleDetails.contentRating');
    case 'rating':
      return t('common.rating');
    case 'rottenTomatoes':
      return t('client.library.describeTitleDetails.rottenTomatoes');
    case 'imdbId':
      return t('screens.adminArea.titleDetails.imdb');
    case 'anilistId':
      return t('screens.adminArea.titleDetails.aniList');
    case 'malId':
      return t('screens.adminArea.titleDetails.myAnimeList');
    case 'tvdbId':
      return t('screens.adminArea.titleDetails.tvdb');
    case 'trailer':
      return t('common.trailer');
    case 'cast':
      return t('common.cast');
    case 'guestStars':
      return t('screens.adminArea.titleDetails.guestStars');
    case 'originalLanguage':
      return t('screens.adminArea.titleDetails.originalLanguage');
    case 'countries':
      return t('screens.adminArea.titleDetails.countries');
    case 'creators':
      return t('screens.adminArea.titleDetails.createdBy');
    case 'directors':
      return t('screens.adminArea.titleDetails.directedBy');
    case 'writers':
      return t('screens.adminArea.titleDetails.writtenBy');
    case 'note':
      return t('screens.adminArea.titleDetails.note');
  }
};

export { labelOfField };
