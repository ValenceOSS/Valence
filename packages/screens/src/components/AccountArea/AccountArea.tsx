import { SettingRow } from '@ValenceUI/SettingRow';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useQuery } from '@tanstack/react-query';
import type { PluginContributions } from '@ValenceContracts/schemas/Plugin';
import { motion } from 'motion/react';
import { ApiKeyPanel } from '@ValenceScreens/components/ApiKeyPanel/ApiKeyPanel';
import { AppPasswordsPanel } from '@ValenceScreens/components/AppPasswordsPanel/AppPasswordsPanel';
import { HistoryPanel } from '@ValenceScreens/components/HistoryPanel/HistoryPanel';
import { SettingList } from '@ValenceUI/SettingList';
import { PanelCard } from '@ValenceUI/PanelCard';
import { HouseholdProfiles } from '@ValenceScreens/components/HouseholdProfiles/HouseholdProfiles';
import { HiddenPanel } from '@ValenceScreens/components/AccountArea/components/HiddenPanel/HiddenPanel';
import { HomeSettings } from '@ValenceScreens/components/AccountArea/components/HomeSettings/HomeSettings';
import { WhileWatchingRows } from '@ValenceScreens/components/AccountArea/components/WhileWatchingRows/WhileWatchingRows';
import { DevicePlaybackRows } from '@ValenceScreens/components/AccountArea/components/DevicePlaybackRows/DevicePlaybackRows';
import { DownloadsPanel } from '@ValenceScreens/components/AccountArea/components/DownloadsPanel/DownloadsPanel';
import { DesktopNotificationsPanel } from '@ValenceScreens/components/AccountArea/components/DesktopNotificationsPanel/DesktopNotificationsPanel';
import { RequestsPanel } from '@ValenceScreens/components/AccountArea/components/RequestsPanel/RequestsPanel';
import { InboxPanel } from '@ValenceScreens/components/AccountArea/components/InboxPanel/InboxPanel';
import { IdentityRows } from '@ValenceScreens/components/IdentityRows/IdentityRows';
import { ProfileNumbers } from '@ValenceScreens/components/AccountArea/components/ProfileNumbers/ProfileNumbers';
import { ProfileLockRow } from '@ValenceScreens/components/AccountArea/components/ProfileLockRow/ProfileLockRow';
import { SignInRows } from '@ValenceScreens/components/AccountArea/components/SignInRows/SignInRows';
import { LanguageRow } from '@ValenceScreens/components/LanguageRow/LanguageRow';
import { DeviceLookRows } from '@ValenceScreens/components/DeviceLookRows/DeviceLookRows';
import { DiscordSettings } from '@ValenceScreens/components/DiscordSettings/DiscordSettings';
import { TwoFactorSetup } from '@ValenceScreens/components/TwoFactorSetup/TwoFactorSetup';
import { PasskeySetup } from '@ValenceScreens/components/PasskeySetup/PasskeySetup';
import { FirstPassword } from '@ValenceScreens/components/FirstPassword/FirstPassword';
import { DeviceList } from '@ValenceScreens/components/DeviceList/DeviceList';
import { SharePanel } from '@ValenceScreens/components/AccountArea/components/SharePanel/SharePanel';
import { PluginSurfaceView } from '@ValenceScreens/components/PluginSurfaceView/PluginSurfaceView';
import type { AccountAreaProps, PluginAccountPage } from './AccountArea.types';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { say } from '@ValenceI18n/say';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';

const NO_PAGES: readonly PluginAccountPage[] = [];

const NO_APP_PLUGINS: PluginContributions['apps'] = [];

/**
 * One page of somebody's own account: who the profile is, what it watched over the last year, its
 * PIN and the details the account signs in with (or, for a profile that isn't the owner, whose
 * account it is on, called its parent's for a child), how Valence looks and plays for it, its home
 * page, what it has watched, hidden and shared, how the account is signed in to and where, and the
 * pages plugins add. Every setting here is kept the moment it is changed.
 *
 * @param user - Whose account it is.
 * @param panel - Which page is showing.
 * @param onChanged - Told when something changed, so the shell can read the account again.
 * @param pluginPages - The account pages plugins add, each drawn from the plugin's own building
 *   blocks.
 * @param appPlugins - The plugins that answer apps outside Valence, which take app passwords.
 */
const AccountArea = ({
  user,
  panel,
  onChanged,
  pluginPages = NO_PAGES,
  appPlugins = NO_APP_PLUGINS,
}: AccountAreaProps) => {
  const { isDemo } = useWhatIMayDo();
  const watching = useQuery(profileQueries.watching()).data;
  const isTheOwner = watching?.isOwner !== false;
  const pluginPage = pluginPages.find((page) => page.id === panel);

  const page =
    panel === 'profile' ? (
      <>
        <PanelCard isFlush>
          <SettingList isInset>
            <IdentityRows onKept={onChanged} />

            {isDemo ? null : <ProfileLockRow />}
          </SettingList>
        </PanelCard>

        <ProfileNumbers />

        {isTheOwner ? (
          <PanelCard
            title={say('common.signingIn')}
            isFlush
            actions={
              <PanelCardInfo
                label={say('common.aboutName', { name: say('common.signingIn') })}
                detail={say('screens.accountArea.onlyAnAdministratorCanChangeYourUsername')}
              />
            }
          >
            <SettingList isInset>
              <SignInRows user={user} />
            </SettingList>
          </PanelCard>
        ) : (
          <PanelCard isFlush>
            <SettingList isInset>
              <SettingRow
                title={
                  watching.isKids ? say('screens.accountArea.parentAccount') : say('common.account')
                }
              >
                <span className="truncate text-sm text-text-muted">{user.name}</span>
              </SettingRow>
            </SettingList>
          </PanelCard>
        )}
      </>
    ) : panel === 'appearance' ? (
      <>
        <PanelCard title={say('screens.accountArea.forThisProfile')} isFlush>
          <SettingList isInset>
            <LanguageRow onKept={onChanged} />
          </SettingList>
        </PanelCard>

        <PanelCard title={say('common.onThisDevice')} isFlush>
          <SettingList isInset>
            <DeviceLookRows />
          </SettingList>
        </PanelCard>
      </>
    ) : panel === 'watching' ? (
      <>
        <PanelCard title={say('screens.accountArea.forThisProfile')} isFlush>
          <SettingList isInset>
            <WhileWatchingRows />
          </SettingList>
        </PanelCard>

        <PanelCard title={say('common.onThisDevice')} isFlush>
          <SettingList isInset>
            <DevicePlaybackRows />
          </SettingList>
        </PanelCard>
      </>
    ) : panel === 'home' ? (
      <HomeSettings />
    ) : panel === 'downloads' ? (
      <DownloadsPanel />
    ) : panel === 'requests' ? (
      <RequestsPanel />
    ) : panel === 'inbox' ? (
      <InboxPanel />
    ) : panel === 'notifications' ? (
      <DesktopNotificationsPanel />
    ) : panel === 'discord' ? (
      <DiscordSettings />
    ) : panel === 'profiles' ? (
      <HouseholdProfiles />
    ) : panel === 'devices' ? (
      <DeviceList />
    ) : panel === 'links' ? (
      <SharePanel />
    ) : panel === 'history' ? (
      <PanelCard title={say('common.history')} isFlush>
        <HistoryPanel />
      </PanelCard>
    ) : panel === 'hidden' ? (
      <HiddenPanel />
    ) : panel === 'security' ? (
      <>
        {isDemo ? null : (
          <PanelCard title={say('common.signingIn')} isFlush>
            <SettingList isInset>
              <FirstPassword onChanged={onChanged} />

              <TwoFactorSetup isEnabled={user.twoFactorEnabled === true} onChanged={onChanged} />

              <PasskeySetup onChanged={onChanged} />
            </SettingList>
          </PanelCard>
        )}

        <PanelCard title={say('screens.accountArea.aPIKeys')} isFlush>
          <ApiKeyPanel />
        </PanelCard>

        {appPlugins.length === 0 ? null : (
          <PanelCard title={say('screens.appPasswordsPanel.appPasswords')} isFlush>
            <AppPasswordsPanel plugins={appPlugins} />
          </PanelCard>
        )}
      </>
    ) : pluginPage === undefined ? null : (
      <PluginSurfaceView
        place={{ kind: 'page', pluginId: pluginPage.pluginId, pageId: pluginPage.pageId }}
      />
    );

  return (
    <motion.div
      key={panel}
      initial={{ opacity: 0, transform: 'translateY(4px)' }}
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
      className="flex min-h-0 w-full flex-1 flex-col gap-4"
    >
      {page}
    </motion.div>
  );
};

AccountArea.displayName = 'AccountArea';

export { AccountArea };
