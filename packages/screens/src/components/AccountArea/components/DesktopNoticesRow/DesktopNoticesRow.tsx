import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import type { DesktopNoticesRowProps } from "@ValenceScreens/components/AccountArea/components/DesktopNoticesRow/DesktopNoticesRow.types";
import { t } from "@ValenceI18n/t";

/**
 * Whether this computer puts a notice up when something new reaches the inbox, in the desktop app.
 *
 * @param isOn - Whether it does.
 * @param onToggle - Told to turn it the other way.
 */
const DesktopNoticesRow = ({ isOn, onToggle }: DesktopNoticesRowProps) => (
  <ListRow
    title={t("screens.accountArea.profileSettings.desktopNotifications")}
    description={t("screens.accountArea.profileSettings.showsANoticeOnThisComputer")}
  >
    <Switch
      label={t("screens.accountArea.profileSettings.desktopNotifications")}
      hideLabel
      checked={isOn}
      onCheckedChange={onToggle}
    />
  </ListRow>
);

DesktopNoticesRow.displayName = "DesktopNoticesRow";

export { DesktopNoticesRow };
