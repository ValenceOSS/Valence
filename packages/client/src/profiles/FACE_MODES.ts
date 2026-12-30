import { t } from "@ValenceI18n/t";

const FACE_MODES = [
  { id: "photo", label: t("screens.faceEditor.faceModes.photo") },
  { id: "drawn", label: t("screens.faceEditor.faceModes.avatar") },
  { id: "initial", label: t("screens.faceEditor.faceModes.letter") },
] as const;

export { FACE_MODES };
