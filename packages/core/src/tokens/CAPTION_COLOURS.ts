import { t } from "@ValenceI18n/t";

const CAPTION_COLOURS = [
  { id: "#ffffff", label: t("common.white") },
  { id: "#ffff00", label: t("common.yellow") },
  { id: "#00ff00", label: t("common.green") },
  { id: "#00ffff", label: t("ui.tokens.captionColours.cyan") },
  { id: "#ff0000", label: t("common.red") },
  { id: "#000000", label: t("common.black") },
] as const;

export { CAPTION_COLOURS };
