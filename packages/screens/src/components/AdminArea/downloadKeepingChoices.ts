import { t } from "@ValenceI18n/t";

const downloadKeepingChoices = [
  { id: "1", label: t("common.aDay") },
  { id: "7", label: t("common.aWeek") },
  { id: "14", label: t("common.twoWeeks") },
  { id: "30", label: t("common.aMonth") },
  { id: "90", label: t("screens.adminArea.downloadKeepingChoices.threeMonths") },
  { id: "0", label: t("screens.adminArea.downloadKeepingChoices.untilDeleted") },
];

export { downloadKeepingChoices };
