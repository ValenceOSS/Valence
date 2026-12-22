import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { toneOfLogo } from '@ValenceLabs/core/components/ProgrammeGuide/toneOfLogo';
import type {
  GuideChannelCellProps,
  LogoTone,
} from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types';

/**
 * A channel at the start of a guide's row, as an entry in a list rather than a tile: its logo, or
 * its name where it has none or the logo won't load, on the guide's own background, pressed to
 * watch it. A logo too dark or too light to be seen on the guide is set on a plate of the other. A wash shows
 * under it while the pointer is over it, the one playing is marked by a bar in the accent colour
 * at its leading edge, and one that won't play is dimmed.
 *
 * @param channel - The channel.
 * @param isPlaying - Whether it is the one playing.
 * @param label - What pressing it is read out as.
 * @param onPress - Told it was pressed.
 */
const GuideChannelCell = ({ channel, isPlaying, label, onPress }: GuideChannelCellProps) => {
  const [read, setRead] = useState<{ logo: string; tone: LogoTone | 'missing' } | null>(null);
  const given = channel.logo === null || channel.logo === undefined ? null : channel.logo;
  const tone = read !== null && read.logo === given ? read.tone : null;
  const logo = tone === 'missing' ? null : given;

  return (
    <div
      data-playing={isPlaying ? '' : undefined}
      data-unavailable={channel.isUnavailable === true ? '' : undefined}
      className="group/channel relative flex h-full items-center rounded-[calc(36px*var(--round))] text-text [transition:background-color_0.2s_ease] has-[button:hover]:bg-wash motion-reduce:transition-none"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute start-0 top-1/2 h-7 w-[3px] -translate-y-1/2 scale-y-0 rounded-full bg-accent opacity-0 [transition:scale_0.26s_var(--bounce-ease),opacity_0.15s_ease] group-data-playing/channel:scale-y-100 group-data-playing/channel:opacity-100 motion-reduce:transition-none"
      />
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={label}
        onClick={onPress}
        className="relative flex h-full min-w-0 flex-1 items-center justify-center rounded-[calc(36px*var(--round))] px-4 py-5 group-data-unavailable/channel:opacity-50"
      >
        {logo === null ? (
          <span className="min-w-0 truncate text-center text-sm font-semibold">{channel.name}</span>
        ) : (
          <span
            data-tone={tone ?? undefined}
            className="flex size-full min-w-0 items-center justify-center rounded-[calc(20px*var(--round))] data-[tone=dark]:bg-(--guide-logo-plate-dark) data-[tone=dark]:px-2 data-[tone=dark]:py-1.5 data-[tone=light]:bg-(--guide-logo-plate-light) data-[tone=light]:px-2 data-[tone=light]:py-1.5"
          >
            <img
              src={logo}
              alt=""
              className="size-full min-w-0 object-contain"
              onLoad={(event) => {
                setRead({ logo, tone: toneOfLogo(event.currentTarget) });
              }}
              onError={() => {
                setRead({ logo, tone: 'missing' });
              }}
            />
          </span>
        )}
      </Button>
    </div>
  );
};
GuideChannelCell.displayName = 'GuideChannelCell';

export { GuideChannelCell };
