import { t } from "@ValenceI18n/t";

const INTERVAL_UNITS = [
  { id: "minutes", label: t("screens.adminArea.addTriggerDialog.minutes") },
  { id: "hours", label: t("screens.adminArea.addTriggerDialog.hours") },
] as const;

export { INTERVAL_UNITS };
