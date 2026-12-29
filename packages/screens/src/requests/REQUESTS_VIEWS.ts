import { t } from '@ValenceI18n/t';

const REQUESTS_VIEWS = [
  { id: 'discover', label: t('common.explore') },
  { id: 'film:popular', label: t('common.movies') },
  { id: 'series:popular', label: t('common.shows') },
  { id: 'books', label: t('common.books') },
  { id: 'mine', label: t('common.requests') },
] as const;

export { REQUESTS_VIEWS };
