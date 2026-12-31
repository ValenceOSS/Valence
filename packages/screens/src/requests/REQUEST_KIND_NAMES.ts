import type { MediaRequestKind } from "@ValenceContracts/schemas/MediaRequest";
import { t } from "@ValenceI18n/t";

const REQUEST_KIND_NAMES: Readonly<Record<MediaRequestKind, string>> = {
  film: t("common.film"),
  series: t("common.series"),
  artist: t("common.artist"),
  album: t("common.album"),
  song: t("contracts.schemas.mediaKind.song"),
  book: t("common.book"),
  bookSeries: t("common.bookSeries"),
};

export { REQUEST_KIND_NAMES };
