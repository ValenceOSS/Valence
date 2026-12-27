import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight as ChevronRightIcon,
  Laptop as LaptopIcon,
  Monitor as MonitorIcon,
  Smartphone as SmartphoneIcon,
  Tv as TvIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { cn } from '@ValenceLabs/core/functions/cn';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { useWhatIsPlaying } from '@ValenceClient/music/useWhatIsPlaying';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { say } from '@ValenceI18n/say';

/**
 * Picks an icon for a device by what it calls itself.
 *
 * @param label - The device's name for itself.
 * @returns The icon.
 */
const iconFor = (label: string): Glyph => {
  const named = label.toLowerCase();

  if (/iphone|android|phone|pixel|galaxy/.test(named)) {
    return SmartphoneIcon;
  }

  if (/tv|television|chromecast|shield/.test(named)) {
    return TvIcon;
  }

  return /mac|laptop|book/.test(named) ? LaptopIcon : MonitorIcon;
};

/**
 * Every other open copy of Valence this person has, and the one to hand the music to.
 *
 * Choosing one sends it what is left of the queue from where this device had got to, and this
 * device goes quiet and becomes a remote for it. Choosing this device again takes the music back,
 * from wherever the other one had reached.
 */
const DevicesPanel = () => {
  const { state, player } = useMusicPlayer();
  const shown = useWhatIsPlaying(state);
  const asked = useQuery(musicQueries.devices());
  const thisDevice = platformInUse().thisClientId();
  const others = (asked.data ?? []).filter((device) => device.clientId !== thisDevice);
  const { remote } = state;
  const isHere = remote === null;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <div
        className={cn(
          'flex items-center gap-3 rounded-tile p-3',
          isHere ? 'bg-wash font-semibold text-text' : 'text-text',
        )}
      >
        <Icon of={iconFor(platformInUse().describeThisClient())} size={22} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{say('common.thisDevice')}</span>
          <span className="truncate text-xs text-muted">
            {isHere
              ? shown === null
                ? say('screens.musicPage.devicesPanel.readyToPlay')
                : say('screens.musicPage.devicesPanel.playingHere')
              : say('screens.musicPage.devicesPanel.controllingLabel', { label: remote.label })}
          </span>
        </span>
        {isHere ? null : (
          <Button
            variant="secondary"
            size="xs"
            onClick={() => {
              player.playHere(shown?.positionSeconds ?? 0, shown?.isPlaying ?? true);
            }}
          >
            {say('common.playHere')}
          </Button>
        )}
      </div>

      <section aria-label={say('common.yourOtherDevices')} className="flex flex-col gap-1">
        <h3 className="px-3 text-xs font-semibold text-muted">{say('common.yourOtherDevices')}</h3>

        {others.length === 0 ? (
          <p className="px-3 text-sm text-muted">
            {say('common.openValenceOnAnotherDeviceSigned')}
          </p>
        ) : (
          <ul className="flex flex-col">
            {others.map((device) => {
              const isChosen = remote?.clientId === device.clientId;

              return (
                <li key={device.clientId}>
                  <Button
                    variant="plain"
                    morph={false}
                    tooltip={false}
                    aria-label={say('common.playOnLabel', { label: device.label })}
                    disabled={state.current === null && device.nowPlaying === null}
                    className={cn(
                      'flex h-auto w-full items-center justify-start gap-3 rounded-tile p-3 text-start whitespace-normal transition-colors duration-150 pointer-fine:hover:bg-wash [&>.v-btn-text]:contents',
                      isChosen ? 'bg-wash font-semibold text-text' : 'text-text',
                    )}
                    onClick={() => {
                      if (!isChosen) {
                        player.playOn({ clientId: device.clientId, label: device.label });
                      }
                    }}
                  >
                    <Icon of={iconFor(device.label)} size={22} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-semibold">{device.label}</span>
                      <span className="truncate text-xs text-muted">
                        {device.nowPlaying === null
                          ? say('common.notPlaying')
                          : `${device.nowPlaying.isPlaying ? say('common.playing') : say('common.pausedOn')} ${device.nowPlaying.title}`}
                      </span>
                    </span>
                    <Icon of={ChevronRightIcon} size={16} />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

DevicesPanel.displayName = 'DevicesPanel';

export { DevicesPanel, iconFor };
