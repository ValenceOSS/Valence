import { t } from "@ValenceI18n/t";
import type { SubtitleReason } from "@ValenceContracts/schemas/SubtitleFinding";

const SUBTITLE_REASON_LABELS = {
  madeForThisFile: t("screens.findSubtitlesDialog.madeForThisFile"),
  sameRelease: t("screens.findSubtitlesDialog.sameRelease"),
  sameGroup: t("screens.findSubtitlesDialog.sameGroup"),
  sameSource: t("screens.findSubtitlesDialog.sameSource"),
  sameResolution: t("screens.findSubtitlesDialog.sameResolution"),
  sameVideoCodec: t("screens.findSubtitlesDialog.sameVideoCodec"),
  sameAudioCodec: t("screens.findSubtitlesDialog.sameAudioCodec"),
  sameService: t("screens.findSubtitlesDialog.sameService"),
  sameEdition: t("screens.findSubtitlesDialog.sameEdition"),
  sameFrameRate: t("screens.findSubtitlesDialog.sameFrameRate"),
  differentFrameRate: t("screens.findSubtitlesDialog.differentFrameRateWillDrift"),
} as const satisfies Record<SubtitleReason, string>;

export { SUBTITLE_REASON_LABELS };
