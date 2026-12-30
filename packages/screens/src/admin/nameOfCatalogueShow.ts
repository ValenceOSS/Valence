import { t } from "@ValenceI18n/t";

/**
 * Names a catalogue show with its year where it has one, which tells apart a revival from the show
 * it carries on, as they are often called the same.
 *
 * @param show - The show's name and the year it began.
 * @returns How it is named.
 */
const nameOfCatalogueShow = (show: { title: string; year: number | null }): string =>
  show.year === null
    ? show.title
    : t("common.titleYear", {
        title: show.title,
        year: show.year.toString(),
      });

export { nameOfCatalogueShow };
