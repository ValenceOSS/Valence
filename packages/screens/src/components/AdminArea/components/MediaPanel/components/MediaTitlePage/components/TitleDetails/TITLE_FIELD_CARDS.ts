import type { TitleField } from '@ValenceContracts/schemas/TitleEdit';
import { t } from '@ValenceI18n/t';

const TITLE_FIELD_CARDS: readonly {
  id: string;
  title: string;
  about?: string;
  fields: readonly TitleField[];
}[] = [
  {
    id: 'names',
    title: t('screens.adminArea.titleDetails.titleAndRelease'),
    about: t('screens.adminArea.titleDetails.aboutTitleAndRelease'),
    fields: ['title', 'originalTitle', 'sortTitle', 'releaseDate', 'addedAt', 'status'],
  },
  {
    id: 'story',
    title: t('screens.adminArea.titleDetails.story'),
    about: t('screens.adminArea.titleDetails.aboutStory'),
    fields: ['tagline', 'overview', 'trailer'],
  },
  {
    id: 'classification',
    title: t('screens.adminArea.titleDetails.classification'),
    about: t('screens.adminArea.titleDetails.aboutClassification'),
    fields: ['genres', 'tags', 'studios', 'networks'],
  },
  {
    id: 'crew',
    title: t('screens.adminArea.titleDetails.originAndCrew'),
    about: t('screens.adminArea.titleDetails.aboutOriginAndCrew'),
    fields: ['originalLanguage', 'countries', 'creators', 'directors', 'writers'],
  },
  {
    id: 'ratings',
    title: t('screens.ratingPanel.ratings'),
    about: t('screens.adminArea.titleDetails.aboutRatings'),
    fields: ['rating', 'rottenTomatoes', 'certifications'],
  },
  {
    id: 'ids',
    title: t('screens.adminArea.titleDetails.ids'),
    about: t('screens.adminArea.titleDetails.aboutIds'),
    fields: ['imdbId', 'tvdbId', 'anilistId', 'malId'],
  },
  {
    id: 'note',
    title: t('screens.adminArea.titleDetails.note'),
    about: t('screens.adminArea.titleDetails.aboutNote'),
    fields: ['note'],
  },
];

export { TITLE_FIELD_CARDS };
