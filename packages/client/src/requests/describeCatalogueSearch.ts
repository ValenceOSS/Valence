import type { CatalogueSearch } from "@ValenceContracts/schemas/CatalogueTitle";
import { t } from "@ValenceI18n/t";

/**
 * What the page of everything a search found of one kind is called.
 *
 * @param searching - The words, and which kind.
 * @returns The heading.
 */
const describeCatalogueSearch = (searching: CatalogueSearch): string =>
  searching.kind === "film"
    ? t("common.filmsForQuery", { query: searching.query })
    : t("common.showsForQuery", { query: searching.query });

export { describeCatalogueSearch };
