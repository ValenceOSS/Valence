import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { DesktopNoticesRow } from '@ValenceScreens/components/AccountArea/components/DesktopNoticesRow/DesktopNoticesRow';
import { NotificationKinds } from '@ValenceScreens/components/AccountArea/components/NotificationKinds/NotificationKinds';
import { useDeviceChoices } from '@ValenceScreens/profiles/useDeviceChoices';
import { say } from '@ValenceI18n/say';

/**
 * The desktop app's notification settings as a page of the account: whether this computer shows
 * notices at all, then which kinds somebody is told about, dimmed while this computer shows none.
 */
const DesktopNotificationsPanel = () => {
  const { choices, change } = useDeviceChoices();

  return (
    <>
      <PanelCard title={say('common.onThisDevice')} isFlush>
        <SettingList isInset>
          <DesktopNoticesRow
            isOn={choices.showsDesktopNotices}
            onToggle={() => {
              change({ showsDesktopNotices: !choices.showsDesktopNotices });
            }}
          />
        </SettingList>
      </PanelCard>

      <NotificationKinds isDimmed={!choices.showsDesktopNotices} />
    </>
  );
};

DesktopNotificationsPanel.displayName = 'DesktopNotificationsPanel';

export { DesktopNotificationsPanel };
