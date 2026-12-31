import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import type { SettingInfoProps } from "@ValenceScreens/components/SettingInfo/SettingInfo.types";
import { t } from "@ValenceI18n/t";

/**
 * The way to read more about a setting, set beside its name, so the explanation is there when it
 * is wanted rather than printed under every setting at once.
 *
 * @param name - The setting.
 * @param detail - What it does.
 */
const SettingInfo = ({ name, detail }: SettingInfoProps) => (
  <PanelCardInfo
    label={t("screens.adminArea.statStrip.aboutLabel", { label: name })}
    detail={detail}
    side="top"
    align="start"
  />
);

SettingInfo.displayName = "SettingInfo";

export { SettingInfo };
