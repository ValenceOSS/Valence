import { t } from "@ValenceI18n/t";

const MOTION_CHOICES = [
  { id: "system", label: t("common.system") },
  { id: "full", label: t("screens.motion.motionChoices.full") },
  { id: "reduced", label: t("screens.motion.motionChoices.reduced") },
] as const;

export { MOTION_CHOICES };
