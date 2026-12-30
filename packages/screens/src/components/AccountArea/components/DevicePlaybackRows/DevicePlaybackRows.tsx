import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { BrowserPlayerStatus } from '@ValenceScreens/components/AccountArea/components/DevicePlaybackRows/components/BrowserPlayerStatus/BrowserPlayerStatus';
import { useBrowserPlayer } from '@ValenceScreens/playback/useBrowserPlayer';
import { useDeviceChoices } from '@ValenceScreens/profiles/useDeviceChoices';
import { t } from '@ValenceI18n/t';

const FORMAT_CHOICES = [
  { id: 'hls', label: t('screens.accountArea.profileSettings.hls') },
  { id: 'dash', label: t('screens.accountArea.profileSettings.dash') },
] as const;

const CONNECTION_CHOICES = [
  { id: '1', label: '1' },
  { id: '2', label: '2' },
  { id: '3', label: '3' },
  { id: '4', label: '4' },
] as const;

/**
 * How this device plays: whether Valence's own player takes the video this browser cannot play by
 * itself, with whether it works here, how many connections a stream fetches over, and which format
 * converted video is sent in. The player is on unless turned off, and can only be turned on where it
 * works, wholly or in part. Each says in a line what it does, with more behind its information
 * button.
 */
const DevicePlaybackRows = () => {
  const { choices, change } = useDeviceChoices();
  const player = useBrowserPlayer();
  const canDirectPlayMore = player.state === 'ready' || player.state === 'partial';

  return (
    <>
      <ListRow
        title={t('screens.accountArea.profileSettings.directPlayMoreVideoCodecs')}
        info={
          <SettingInfo
            name={t('screens.accountArea.profileSettings.directPlayMoreVideoCodecs')}
            detail={t('screens.accountArea.profileSettings.decodesVideoWithWebGpu')}
          />
        }
        description={
          <span className="flex flex-col items-start gap-1.5">
            {t('screens.accountArea.short.browserPlayer')}
            <BrowserPlayerStatus player={player} />
          </span>
        }
      >
        <Switch
          label={t('screens.accountArea.profileSettings.directPlayMoreVideoCodecs')}
          hideLabel
          checked={canDirectPlayMore && choices.directPlaysMore}
          disabled={!canDirectPlayMore}
          onCheckedChange={() => {
            change({ directPlaysMore: !choices.directPlaysMore });
          }}
        />
      </ListRow>

      <ListRow
        title={t('screens.accountArea.profileSettings.connectionsPerStream')}
        description={t('screens.accountArea.short.connections')}
        info={
          <SettingInfo
            name={t('screens.accountArea.profileSettings.connectionsPerStream')}
            detail={t('screens.accountArea.profileSettings.videoStreamsInShortPieces')}
          />
        }
      >
        <ToggleGroup
          size="sm"
          fill
          className="w-64 max-w-full"
          label={t('screens.accountArea.profileSettings.connectionsPerStream')}
          value={choices.connections.toString()}
          onValueChange={(chosen) => {
            change({ connections: Number(chosen) });
          }}
        >
          {CONNECTION_CHOICES.map((one) => (
            <Toggle key={one.id} value={one.id}>
              {one.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </ListRow>

      <ListRow
        title={t('screens.accountArea.profileSettings.streamingFormat')}
        description={t('screens.accountArea.short.streamingFormat')}
        info={
          <SettingInfo
            name={t('screens.accountArea.profileSettings.streamingFormat')}
            detail={t('screens.accountArea.profileSettings.convertedVideoComesInPieces')}
          />
        }
      >
        <ToggleGroup
          size="sm"
          fill
          className="w-64 max-w-full"
          label={t('screens.accountArea.profileSettings.streamingFormat')}
          value={choices.streamingFormat}
          onValueChange={(chosen) => {
            change({ streamingFormat: chosen === 'dash' ? 'dash' : 'hls' });
          }}
        >
          {FORMAT_CHOICES.map((one) => (
            <Toggle key={one.id} value={one.id}>
              {one.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </ListRow>
    </>
  );
};

DevicePlaybackRows.displayName = 'DevicePlaybackRows';

export { DevicePlaybackRows };
