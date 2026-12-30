import {
  BookOpen as BookOpenIcon,
  Film as FilmIcon,
  Headphones as HeadphonesIcon,
  MusicNote as MusicNoteIcon,
  Sparkles as SparklesIcon,
  Tv as TvIcon,
} from "@keyline-icons/react/fill";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import { t } from "@ValenceI18n/t";

const LIBRARY_KIND_NAMES: Readonly<
  Record<LibraryKind, { label: string; icon: Glyph; colour: string }>
> = {
  movies: { label: t("common.films"), icon: FilmIcon, colour: "var(--color-accent)" },
  shows: { label: t("common.series"), icon: TvIcon, colour: "var(--color-success)" },
  anime: { label: t("common.anime"), icon: SparklesIcon, colour: "var(--color-danger)" },
  music: { label: t("common.music"), icon: MusicNoteIcon, colour: "var(--color-highlight)" },
  books: { label: t("common.books"), icon: BookOpenIcon, colour: "var(--color-busy)" },
  audiobooks: {
    label: t("screens.adminArea.cataloguePanel.audiobooks"),
    icon: HeadphonesIcon,
    colour: "var(--color-inbound)",
  },
};

export { LIBRARY_KIND_NAMES };
