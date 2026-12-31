import type { CAPTION_WEIGHTS } from "@ValenceClient/playback/CAPTION_WEIGHTS";
import { t } from "@ValenceI18n/t";

/**
 * Names how heavy caption lettering is drawn, the way the settings offer it.
 *
 * @param weight - The weight.
 * @returns Its name.
 */
const nameCaptionWeight = (weight: (typeof CAPTION_WEIGHTS)[number]): string => {
  switch (weight) {
    case "light":
      return t("common.light");
    case "regular":
      return t("client.playback.nameCaptionWeight.regular");
    case "medium":
      return t("common.medium");
    case "bold":
      return t("client.playback.nameCaptionWeight.bold");
    case "heavy":
      return t("common.heavy");
  }
};

export { nameCaptionWeight };
