import type { Indexer, IndexerSearchMode } from "@ValenceContracts/schemas/Indexer";
import { t } from "@ValenceI18n/t";

const MODE_WORDS: Record<IndexerSearchMode, string> = {
  search: t("screens.adminArea.describeIndexerSearches.keywords"),
  movie: t("common.films"),
  tv: t("common.series"),
  music: t("common.music"),
  book: t("common.books"),
};

/**
 * Says what an indexer can be searched for, in the words the page uses.
 *
 * @param indexer - The indexer.
 * @returns The kinds of search it takes, or that nobody has asked yet.
 */
const describeIndexerSearches = (indexer: Indexer): string =>
  indexer.capabilities === null
    ? t("screens.indexersPanel.describeIndexerSearches.testItToFindOut")
    : indexer.capabilities.modes.map((one) => MODE_WORDS[one.mode]).join(" · ") ||
      t("common.words");

export { describeIndexerSearches };
