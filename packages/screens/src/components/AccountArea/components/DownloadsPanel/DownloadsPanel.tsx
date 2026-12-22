import { Card } from '@ValenceLabs/core/components/Card/Card';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { ScrollArea } from '@ValenceLabs/core/components/ScrollArea/ScrollArea';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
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
    <ScrollArea
      label={say('common.downloads')}
      className="min-h-0 flex-1"
      contentClassName="flex min-h-full flex-col gap-4"
    >
      {isKeepable ? (
        <Card look="well" padding="sm">
          <List inset>
            <ListRow
              inline
              title={say('screens.downloadsDialog.goOffline')}
              description={say('screens.downloadsDialog.showOnlyWhatIsOnThis')}
            >
              <Switch
                checked={isByChoice}
                label={say('screens.downloadsDialog.goOffline')}
                hideLabel
                onCheckedChange={(isOn) => {
                  goOffline(isOn);
                }}
              />
            </ListRow>
          </List>
        </Card>
      ) : null}

      <DownloadList />

      {isKeepable && listening.here.length > 0 ? <KeptListeningList /> : null}
    </ScrollArea>
  );
};

DownloadsPanel.displayName = 'DownloadsPanel';

export { DownloadsPanel };
