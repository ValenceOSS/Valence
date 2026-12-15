import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import type { DesktopNoticesRowProps } from './DesktopNoticesRow.types';
import { say } from '@ValenceI18n/say';

/**
 * Whether this computer puts a notice up when something new reaches the inbox, in the desktop app.
 *
 * @param isOn - Whether it does.
 * @param onToggle - Told to turn it the other way.
 */
const DesktopNoticesRow = ({ isOn, onToggle }: DesktopNoticesRowProps) => (
  <SettingRow
    title={say('screens.accountArea.profileSettings.desktopNotifications')}
    description={say('screens.accountArea.profileSettings.showsANoticeOnThisComputer')}
  >
    <Switch
      label={say('screens.accountArea.profileSettings.desktopNotifications')}
      isLabelHidden
      isOn={isOn}
      onToggle={onToggle}
    />
  </SettingRow>
);

DesktopNoticesRow.displayName = 'DesktopNoticesRow';

export { DesktopNoticesRow };
