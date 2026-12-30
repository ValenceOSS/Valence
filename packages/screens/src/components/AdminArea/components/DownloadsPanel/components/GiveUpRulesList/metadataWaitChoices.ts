import { t } from "@ValenceI18n/t";

const metadataWaitChoices = [
  { id: "15", label: t("screens.giveUpRulesList.metadataWaitChoices.fifteenMinutes") },
  { id: "30", label: t("screens.giveUpRulesList.metadataWaitChoices.halfAnHour") },
  { id: "60", label: t("common.anHour") },
  { id: "180", label: t("common.threeHours") },
  { id: "360", label: t("common.sixHours") },
  { id: "1440", label: t("common.aDay") },
];

export { metadataWaitChoices };
