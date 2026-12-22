import { Button } from '@ValenceLabs/core/components/Button/Button';
import { cn } from '@ValenceLabs/core/functions/cn';
import type { GuideChannelCellProps } from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types';

/**
 * A channel at the start of a guide's row, pressed to watch it. A channel with a logo is a dark
 * tile with the logo large in its middle. One without a logo is a tile like the
 * programmes beside it, with its name written large. Its number sits small in the corner. The
 * one playing is ringed in the accent colour, and one that won't play is dimmed. Anything the
 * caller adds, such as keeping it as a favourite, sits at its end, shown while the pointer is over
 * the tile, while it has the keyboard, once it is pressed, and always on a touch screen.
 *
 * @param channel - The channel.
 * @param isPlaying - Whether it is the one playing.
 * @param label - What pressing it is read out as.
 * @param numberLabel - The channel's number, as it is written in the corner.
 * @param onPress - Told it was pressed.
 * @param actions - Anything more to do with the channel.
 */
const GuideChannelCell = ({
  channel,
  isPlaying,
  label,
  numberLabel,
  onPress,
  actions,
}: GuideChannelCellProps) => {
  const logo = channel.logo === null || channel.logo === undefined ? null : channel.logo;

  return (
    <div
      data-playing={isPlaying ? '' : undefined}
      data-logo={logo === null ? undefined : ''}
      data-unavailable={channel.isUnavailable === true ? '' : undefined}
      className="group/channel relative flex h-full items-center overflow-clip rounded-[calc(44px*var(--round))] bg-wash pe-2 text-text [box-shadow:var(--guide-edge)] [transition:background-color_0.2s_ease,box-shadow_0.2s_ease] has-[button:hover]:bg-wash-hover data-logo:bg-(--guide-logo-plate) data-logo:text-(--guide-logo-ink) data-playing:[box-shadow:inset_0_0_0_2px_var(--color-accent),var(--guide-playing-shadow)] motion-reduce:transition-none"
    >
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={label}
        onClick={onPress}
        className="relative flex h-full min-w-0 flex-1 items-center justify-center rounded-[calc(44px*var(--round))] px-3 group-data-unavailable/channel:opacity-50"
      >
        {numberLabel === '' ? null : (
          <span className="absolute start-3 top-2 text-[11px] leading-none font-medium text-muted tabular-nums group-data-logo/channel:text-(--guide-logo-ink-soft) group-data-playing/channel:text-accent">
            {numberLabel}
          </span>
        )}
        {logo === null ? (
          <span className="min-w-0 truncate text-base font-semibold">{channel.name}</span>
        ) : (
          <img
            src={logo}
            alt=""
            className="max-h-12 max-w-[82%] min-w-0 object-contain [filter:var(--guide-logo-shadow)]"
          />
        )}
      </Button>
      {actions === undefined ? null : (
        <div
          className={cn(
            'flex shrink-0 items-center opacity-0 [transition:opacity_0.15s_ease] group-hover/channel:opacity-100 focus-within:opacity-100 has-[[aria-pressed=true]]:opacity-100 pointer-coarse:opacity-100 motion-reduce:transition-none',
            logo === null ? '' : '[color-scheme:dark]',
          )}
        >
          {actions}
        </div>
      )}
    </div>
  );
};
GuideChannelCell.displayName = 'GuideChannelCell';

export { GuideChannelCell };
