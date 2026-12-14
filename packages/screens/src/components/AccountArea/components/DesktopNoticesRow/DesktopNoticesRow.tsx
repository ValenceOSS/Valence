import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { useDeviceChoices } from '@ValenceScreens/profiles/useDeviceChoices';
import { say } from '@ValenceI18n/say';

/**
 * Whether this computer puts a notice up when something new reaches the inbox, in the desktop app.
 */
const DesktopNoticesRow = () => {
  const { choices, change } = useDeviceChoices();

  return (
    <SettingRow
      title={say('screens.accountArea.profileSettings.desktopNotifications')}
      description={say('screens.accountArea.profileSettings.showsANoticeOnThisComputer')}
    >
      <Switch
        label={say('screens.accountArea.profileSettings.desktopNotifications')}
        isLabelHidden
        isOn={choices.showsDesktopNotices}
        onToggle={() => {
          change({ showsDesktopNotices: !choices.showsDesktopNotices });
        }}
      />
    </SettingRow>
  );
};

DesktopNoticesRow.displayName = 'DesktopNoticesRow';

export { DesktopNoticesRow };
