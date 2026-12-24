import {
  BookOpen as BookOpenIcon,
  Film as FilmIcon,
  Headphones as HeadphonesIcon,
  MusicNote as MusicNoteIcon,
  Sparkles as SparklesIcon,
  Tv as TvIcon,
} from '@keyline-icons/react/fill';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { say } from '@ValenceI18n/say';

const LIBRARY_KIND_NAMES: Readonly<
  Record<LibraryKind, { label: string; icon: Glyph; colour: string }>
> = {
  movies: { label: say('common.films'), icon: FilmIcon, colour: 'var(--color-accent)' },
  shows: { label: say('common.series'), icon: TvIcon, colour: 'var(--color-success)' },
  anime: { label: say('common.anime'), icon: SparklesIcon, colour: 'var(--color-danger)' },
  music: { label: say('common.music'), icon: MusicNoteIcon, colour: 'var(--color-highlight)' },
  books: { label: say('common.books'), icon: BookOpenIcon, colour: 'var(--color-busy)' },
  audiobooks: {
    label: say('screens.adminArea.cataloguePanel.audiobooks'),
    icon: HeadphonesIcon,
    colour: 'var(--color-inbound)',
  },
};

export { LIBRARY_KIND_NAMES };
