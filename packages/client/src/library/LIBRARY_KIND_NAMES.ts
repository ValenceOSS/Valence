import type { LibraryKind } from "@ValenceContracts/schemas/Library";
import { t } from "@ValenceI18n/t";

const LIBRARY_KIND_NAMES: Readonly<Record<LibraryKind, string>> = {
  movies: t("common.movies"),
  shows: t("common.shows"),
  anime: t("common.anime"),
  music: t("common.music"),
  books: t("common.books"),
  audiobooks: t("screens.adminArea.cataloguePanel.audiobooks"),
};

export { LIBRARY_KIND_NAMES };
