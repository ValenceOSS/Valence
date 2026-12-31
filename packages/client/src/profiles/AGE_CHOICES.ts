import { t } from "@ValenceI18n/t";

const AGE_CHOICES = [
  {
    id: "none",
    label: t("common.noCeiling"),
    detail: t("screens.adminArea.ageChoices.anythingInThisLibrary"),
  },
  {
    id: "0",
    label: t("common.suitableForAll"),
    detail: t("screens.adminArea.ageChoices.uAndGOnly"),
  },
  {
    id: "8",
    label: t("screens.adminArea.ageChoices.upTo8"),
    detail: t("screens.adminArea.ageChoices.pGAndBelow"),
  },
  {
    id: "12",
    label: t("screens.adminArea.ageChoices.upTo12"),
    detail: t("screens.adminArea.ageChoices.n1212AAndBelow"),
  },
  {
    id: "15",
    label: t("screens.adminArea.ageChoices.upTo15"),
    detail: t("screens.adminArea.ageChoices.n15AndBelow"),
  },
  {
    id: "18",
    label: t("screens.adminArea.ageChoices.upTo18"),
    detail: t("screens.adminArea.ageChoices.everythingCertificated"),
  },
];

export { AGE_CHOICES };
