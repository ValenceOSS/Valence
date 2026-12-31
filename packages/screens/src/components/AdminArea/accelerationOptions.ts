import { t } from "@ValenceI18n/t";

const accelerationOptions = [
  {
    id: "",
    label: t("common.automatic"),
    detail: t("screens.adminArea.accelerationOptions.useWhicheverTheMachineProvesIt"),
  },
  {
    id: "vaapi",
    label: t("screens.adminArea.accelerationOptions.vAAPI"),
    detail: t("screens.adminArea.accelerationOptions.intelAndAMDOnLinux"),
  },
  { id: "qsv", label: "QuickSync", detail: t("screens.adminArea.accelerationOptions.intel") },
  {
    id: "nvenc",
    label: t("screens.adminArea.accelerationOptions.nVENC"),
    detail: t("screens.adminArea.accelerationOptions.nVIDIA"),
  },
  {
    id: "amf",
    label: t("screens.adminArea.accelerationOptions.aMF"),
    detail: t("screens.adminArea.accelerationOptions.aMDNeedsTheProprietaryDriver"),
  },
  {
    id: "videotoolbox",
    label: "VideoToolbox",
    detail: t("screens.adminArea.accelerationOptions.apple"),
  },
  {
    id: "rkmpp",
    label: t("screens.adminArea.accelerationOptions.rKMPP"),
    detail: t("screens.adminArea.accelerationOptions.rockchip"),
  },
  {
    id: "mediafoundation",
    label: t("screens.adminArea.accelerationOptions.mediaFoundation"),
    detail: t("screens.adminArea.accelerationOptions.qualcommOnWindows"),
  },
  {
    id: "none",
    label: t("common.softwareOnly"),
    detail: t("screens.adminArea.accelerationOptions.neverUseTheHardware"),
  },
];

export { accelerationOptions };
