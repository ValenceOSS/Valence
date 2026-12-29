import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import { t } from '@ValenceI18n/t';

const LIBRARY_PRESETS = [
  { id: 'movies', label: t('common.movies'), kind: 'movies', flavour: null },
  { id: 'shows', label: t('common.shows'), kind: 'shows', flavour: null },
  { id: 'anime', label: t('common.anime'), kind: 'anime', flavour: null },
  { id: 'music', label: t('common.music'), kind: 'music', flavour: null },
  { id: 'books', label: t('common.books'), kind: 'books', flavour: null },
  {
    id: 'audiobooks',
    label: t('screens.adminArea.cataloguePanel.audiobooks'),
    kind: 'audiobooks',
    flavour: null,
  },
  {
    id: 'manga',
    label: t('screens.addLibraryDialog.libraryPresets.manga'),
    kind: 'books',
    flavour: t('screens.addLibraryDialog.libraryPresets.manga'),
  },
] as const satisfies readonly {
  id: string;
  label: string;
  kind: LibraryKind;
  flavour: string | null;
}[];

export { LIBRARY_PRESETS };
