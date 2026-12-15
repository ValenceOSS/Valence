import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { canKeepFiles } from '@ValenceClient/downloads/canKeepFiles';
import { useKeptListening } from '@ValenceClient/downloads/useKeptListening';
import { useOfflineMode } from '@ValenceClient/offline/useOfflineMode';
import { DownloadList } from '@ValenceScreens/components/DownloadList/DownloadList';
import { KeptListeningList } from '@ValenceScreens/components/KeptListeningList/KeptListeningList';
import { say } from '@ValenceI18n/say';

/**
 * Everything somebody has asked the server to prepare, as a page of their account: the switch for
 * going offline, what has been asked for and how far each has got, and the music and audiobooks this
 * device keeps.
 *
 * A browser cannot keep files, so there it only shows how far along everything asked for on other
 * devices has got. Going offline is offered only where files can be kept: a client that can hold
 * nothing has nothing to be offline with.
 */
const DownloadsPanel = () => {
  const { isByChoice, goOffline } = useOfflineMode();
  const isKeepable = canKeepFiles();
  const listening = useKeptListening();

  return (
    <>
      {isKeepable ? (
        <PanelCard isFlush>
          <SettingList isInset>
            <SettingRow
              title={say('screens.downloadsDialog.goOffline')}
              description={say('screens.downloadsDialog.showOnlyWhatIsOnThis')}
            >
              <Switch
                isOn={isByChoice}
                label={say('screens.downloadsDialog.goOffline')}
                isLabelHidden
                onToggle={() => {
                  goOffline(!isByChoice);
                }}
              />
            </SettingRow>
          </SettingList>
        </PanelCard>
      ) : null}

      <PanelCard isFlush>
        <DownloadList />
      </PanelCard>

      {isKeepable && listening.here.length > 0 ? (
        <PanelCard isFlush>
          <KeptListeningList />
        </PanelCard>
      ) : null}
    </>
  );
};

DownloadsPanel.displayName = 'DownloadsPanel';

export { DownloadsPanel };
