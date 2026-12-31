import { z } from "zod";
import { t } from "@ValenceI18n/t";

const MEDIA_KINDS = [
  "movie",
  "episode",
  "season",
  "series",
  "album",
  "song",
  "video",
  "book",
] as const;

const MediaKindSchema = z.enum(MEDIA_KINDS);

type MediaKind = (typeof MEDIA_KINDS)[number];

const MEDIA_KIND_LABELS: Record<MediaKind, string> = {
  movie: t("common.film"),
  episode: t("common.episode"),
  season: t("common.season"),
  series: t("common.series"),
  album: t("common.album"),
  song: t("contracts.schemas.mediaKind.song"),
  video: t("common.video"),
  book: t("common.book"),
};

export { MEDIA_KIND_LABELS, MEDIA_KINDS, MediaKindSchema };

export type { MediaKind };
