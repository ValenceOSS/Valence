import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { GuideChannelCellProps } from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types';

/**
 * A channel at the start of a guide's row, pressed to watch it: a dark tile with the channel's
 * logo large in its middle, or a tile like the programmes beside it with its name written large
 * where it has no logo. The one playing is ringed in the accent colour, and one that won't play
 * is dimmed.
 *
 * @param channel - The channel.
 * @param isPlaying - Whether it is the one playing.
 * @param label - What pressing it is read out as.
 * @param onPress - Told it was pressed.
 */
const GuideChannelCell = ({ channel, isPlaying, label, onPress }: GuideChannelCellProps) => {
  const logo = channel.logo === null || channel.logo === undefined ? null : channel.logo;

  return (
    <div
      data-playing={isPlaying ? '' : undefined}
      data-logo={logo === null ? undefined : ''}
      data-unavailable={channel.isUnavailable === true ? '' : undefined}
      className="group/channel relative flex h-full items-center overflow-clip rounded-[calc(44px*var(--round))] bg-wash text-text [box-shadow:var(--guide-edge)] [transition:background-color_0.2s_ease,box-shadow_0.2s_ease] has-[button:hover]:bg-wash-hover data-logo:bg-(--guide-logo-plate) data-logo:text-(--guide-logo-ink) data-playing:[box-shadow:inset_0_0_0_2px_var(--color-accent),var(--guide-playing-shadow)] motion-reduce:transition-none"
    >
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={label}
        onClick={onPress}
        className="relative flex h-full min-w-0 flex-1 items-center justify-center rounded-[calc(44px*var(--round))] px-5 py-4 group-data-unavailable/channel:opacity-50"
      >
        {logo === null ? (
          <span className="min-w-0 truncate text-center text-[15px] font-semibold">
            {channel.name}
          </span>
        ) : (
          <img
            src={logo}
            alt=""
            className="size-full min-w-0 object-contain [filter:var(--guide-logo-shadow)]"
          />
        )}
      </Button>
    </div>
  );
};
GuideChannelCell.displayName = 'GuideChannelCell';

export { GuideChannelCell };
