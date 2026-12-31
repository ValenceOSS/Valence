import type { BookStatus } from "@ValenceClient/books/bookStatusOf";
import { t } from "@ValenceI18n/t";

/**
 * What a stage somebody is at with a book is called: a book heard to the end is finished, one read
 * to the end is read.
 *
 * @param status - The stage.
 * @param keeps - Whether the book is one to read or to hear.
 * @returns Its name.
 */
const nameBookStatus = (status: BookStatus, keeps: "read" | "heard"): string =>
  status === "notStarted"
    ? t("screens.smartRules.notStarted")
    : status === "inProgress"
      ? t("common.inProgress")
      : status === "didNotFinish"
        ? t("screens.bookDialog.didNotFinish")
        : keeps === "heard"
          ? t("common.finished")
          : t("common.read");

export { nameBookStatus };
