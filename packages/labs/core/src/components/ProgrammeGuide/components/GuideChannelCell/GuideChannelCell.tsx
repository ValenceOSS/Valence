import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { GuideChannelCellProps } from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types';

/**
 * A channel at the start of a guide's row, as a tile like the programmes beside it, pressed to
 * watch it: its number and its logo, or its name where it has none. It is tinted in the accent
 * colour while it is playing and dimmed where it won't play, and anything the caller adds, such
 * as keeping it as a favourite, sits at its end.
 *
 * @param channel - The channel.
 * @param isPlaying - Whether it is the one playing.
 * @param label - What pressing it is read out as.
 * @param onPress - Told it was pressed.
 * @param actions - Anything more to do with the channel.
 */
const GuideChannelCell = ({
  channel,
  isPlaying,
  label,
  onPress,
  actions,
}: GuideChannelCellProps) => (
  <div
    data-playing={isPlaying ? '' : undefined}
    data-unavailable={channel.isUnavailable === true ? '' : undefined}
    className="group/channel relative flex h-full items-center gap-1 rounded-[calc(44px*var(--round))] bg-wash pe-2 [box-shadow:var(--guide-edge)] [transition:background-color_0.2s_ease] has-[button:hover]:bg-wash-hover data-playing:bg-[color-mix(in_oklab,var(--color-accent)_24%,transparent)] motion-reduce:transition-none"
  >
    <Button
      variant="plain"
      morph={false}
      tooltip={false}
      aria-label={label}
      onClick={onPress}
      className="flex h-full min-w-0 flex-1 items-center justify-start gap-3 rounded-[calc(44px*var(--round))] ps-4 text-start group-data-unavailable/channel:opacity-50"
    >
      <span className="w-6 shrink-0 text-sm text-muted tabular-nums group-data-playing/channel:text-accent">
        {channel.number ?? ''}
      </span>
      {channel.logo === null || channel.logo === undefined ? (
        <span className="min-w-0 truncate text-[15px] font-semibold text-text">{channel.name}</span>
      ) : (
        <img src={channel.logo} alt="" className="h-8 max-w-24 min-w-0 object-contain" />
      )}
    </Button>
    {actions === undefined ? null : <div className="flex shrink-0 items-center">{actions}</div>}
  </div>
);
GuideChannelCell.displayName = 'GuideChannelCell';

export { GuideChannelCell };
