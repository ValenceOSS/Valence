import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { cropLogo } from '@ValenceLabs/core/components/ProgrammeGuide/cropLogo';
import { readLogo } from '@ValenceLabs/core/components/ProgrammeGuide/readLogo';
import type {
  GuideChannelCellProps,
  LogoReading,
} from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types';

/**
 * A channel at the start of a guide's row, as an entry in a list rather than a tile: its logo, or
 * its name where it has none or the logo won't load, on the guide's own background, pressed to
 * watch it. Every logo fills the same box, cropped to what it draws, and one too dark or too
 * light to be seen on the guide is set on a plate of the other. A wash shows
 * under it while the pointer is over it, the one playing is marked by a bar in the accent colour
 * at its leading edge, and one that won't play is dimmed.
 *
 * @param channel - The channel.
 * @param isPlaying - Whether it is the one playing.
 * @param label - What pressing it is read out as.
 * @param onPress - Told it was pressed.
 */
const GuideChannelCell = ({ channel, isPlaying, label, onPress }: GuideChannelCellProps) => {
  const [read, setRead] = useState<{
    logo: string;
    reading: LogoReading | 'missing' | null;
    cropped: string | null;
  } | null>(null);
  const given = channel.logo === null || channel.logo === undefined ? null : channel.logo;
  const reading = read !== null && read.logo === given ? read.reading : null;
  const logo = reading === 'missing' ? null : given;
  const tone = reading === null || reading === 'missing' ? null : reading.tone;
  const shown = read !== null && read.logo === given ? read.cropped : null;

  return (
    <div
      data-playing={isPlaying ? '' : undefined}
      data-unavailable={channel.isUnavailable === true ? '' : undefined}
      className="group/channel relative flex h-full items-center rounded-[calc(28px*var(--round))] text-text [transition:background-color_0.2s_ease] has-[button:hover]:bg-wash motion-reduce:transition-none"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute start-0 top-1/2 h-5 w-[3px] -translate-y-1/2 scale-y-0 rounded-full bg-accent opacity-0 [transition:scale_0.26s_var(--bounce-ease),opacity_0.15s_ease] group-data-playing/channel:scale-y-100 group-data-playing/channel:opacity-100 motion-reduce:transition-none"
      />
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={label}
        onClick={onPress}
        className="relative flex h-full min-w-0 flex-1 items-center justify-center rounded-[calc(28px*var(--round))] px-3 group-data-unavailable/channel:opacity-50"
      >
        {logo === null ? (
          <span className="min-w-0 truncate text-center text-xs font-semibold">{channel.name}</span>
        ) : (
          <span
            data-tone={tone ?? undefined}
            className="flex h-8 w-full min-w-0 items-center justify-center rounded-[calc(20px*var(--round))] data-[tone=dark]:bg-(--guide-logo-plate-dark) data-[tone=dark]:px-2 data-[tone=dark]:py-1.5 data-[tone=light]:bg-(--guide-logo-plate-light) data-[tone=light]:px-2 data-[tone=light]:py-1.5"
          >
            <img
              key={logo}
              src={shown ?? logo}
              alt=""
              className="size-full min-w-0 object-contain"
              onLoad={(event) => {
                if (shown !== null) {
                  return;
                }

                const next = readLogo(event.currentTarget);

                setRead({
                  logo,
                  reading: next,
                  cropped:
                    next?.crop === null || next === null
                      ? null
                      : cropLogo(event.currentTarget, next.crop),
                });
              }}
              onError={() => {
                setRead({ logo, reading: 'missing', cropped: null });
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
