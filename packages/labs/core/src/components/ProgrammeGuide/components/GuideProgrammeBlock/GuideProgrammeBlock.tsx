import { Button } from '@ValenceLabs/core/components/Button/Button';
import { GUIDE_SIZES } from '@ValenceLabs/core/components/ProgrammeGuide/GUIDE_SIZES';
import type { GuideProgrammeBlockProps } from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types';

/**
 * One programme on a guide's row, as a tile pressed to watch its channel: a short line above the
 * title saying when it starts, or how long is left of it while it is on, and the title. The one
 * playing is filled in the primary colour with how far through it is along its top; one that has
 * finished is dimmed. With no programme, the tile says the channel is live without a guide.
 *
 * @param programme - What is on, or nothing where the guide doesn't know.
 * @param left - Where the tile starts along the row, in pixels.
 * @param width - How wide the tile is, in pixels.
 * @param now - The time now, in milliseconds.
 * @param isPlaying - Whether this is what is playing.
 * @param above - The line above the title.
 * @param label - The title, or what is said in place of one.
 * @param onPress - Told the tile was pressed.
 */
const GuideProgrammeBlock = ({
  programme,
  left,
  width,
  now,
  isPlaying,
  above,
  label,
  onPress,
}: GuideProgrammeBlockProps) => {
  const isOn = programme !== null && programme.startsAt <= now && now < programme.endsAt;
  const isOver = programme !== null && programme.endsAt <= now;
  const through =
    programme === null || !isOn
      ? 0
      : (now - programme.startsAt) / Math.max(programme.endsAt - programme.startsAt, 1);

  return (
    <div
      data-playing={isPlaying ? '' : undefined}
      data-over={isOver ? '' : undefined}
      className="group/programme absolute inset-y-0 flex min-w-0 flex-col items-start justify-center overflow-clip rounded-[10px] bg-wash px-5 text-text [transition:background-color_0.2s_ease,opacity_0.2s_ease] has-[button:hover]:bg-wash-hover data-over:opacity-45 data-playing:bg-primary data-playing:text-on-primary data-playing:has-[button:hover]:bg-primary motion-reduce:transition-none"
      style={{ left: `${left.toString()}px`, width: `${width.toString()}px` }}
    >
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={[above, label].filter(Boolean).join(', ')}
        onClick={onPress}
        className="absolute inset-0 z-0"
      />
      {isPlaying && isOn ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute start-0 top-0 h-1 w-full origin-left bg-[color-mix(in_oklab,var(--color-on-primary)_70%,transparent)] [transition:scale_1s_linear] motion-reduce:transition-none"
          style={{ scale: `${through.toString()} 1` }}
        />
      ) : null}
      <span
        className="pointer-events-none sticky flex max-w-full min-w-0 flex-col gap-0.5"
        style={{ left: `${(GUIDE_SIZES.channel + 20).toString()}px` }}
      >
        {above === '' ? null : (
          <span
            aria-hidden="true"
            className="max-w-full truncate text-xs text-muted tabular-nums group-data-playing/programme:text-[color-mix(in_oklab,var(--color-on-primary)_75%,transparent)]"
          >
            {above}
          </span>
        )}
        <span
          aria-hidden="true"
          className="max-w-full truncate text-[15px] leading-5 font-medium group-data-playing/programme:font-semibold"
        >
          {label}
        </span>
      </span>
    </div>
  );
};
GuideProgrammeBlock.displayName = 'GuideProgrammeBlock';

export { GuideProgrammeBlock };
