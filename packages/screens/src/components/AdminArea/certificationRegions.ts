import { t } from "@ValenceI18n/t";

const certificationRegions = [
  {
    id: "GB",
    label: t("screens.adminArea.certificationRegions.unitedKingdom"),
    detail: t("screens.adminArea.certificationRegions.uPG121518"),
  },
  {
    id: "US",
    label: t("screens.adminArea.certificationRegions.unitedStates"),
    detail: t("screens.adminArea.certificationRegions.gPGPG13RNC"),
  },
  {
    id: "IE",
    label: t("screens.adminArea.certificationRegions.ireland"),
    detail: t("screens.adminArea.certificationRegions.gPG12A15A1618"),
  },
  {
    id: "AU",
    label: t("screens.adminArea.certificationRegions.australia"),
    detail: t("screens.adminArea.certificationRegions.gPGMMA15R18"),
  },
  {
    id: "DE",
    label: t("screens.adminArea.certificationRegions.germany"),
    detail: t("screens.adminArea.certificationRegions.fSK06121618"),
  },
  {
    id: "FR",
    label: t("screens.adminArea.certificationRegions.france"),
    detail: "0, 12, 16, 18",
  },
  {
    id: "NL",
    label: t("screens.adminArea.certificationRegions.netherlands"),
    detail: "0, 6, 9, 12, 14, 16, 18",
  },
  {
    id: "ES",
    label: t("screens.adminArea.certificationRegions.spain"),
    detail: "0, 7, 12, 16, 18",
  },
];

export { certificationRegions };
