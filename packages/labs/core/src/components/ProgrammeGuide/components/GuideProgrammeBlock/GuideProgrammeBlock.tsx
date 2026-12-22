import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { GUIDE_SIZES } from '@ValenceLabs/core/components/ProgrammeGuide/GUIDE_SIZES';
import type { GuideProgrammeBlockProps } from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types';

/**
 * One programme on a guide's row, as a tile pressed to watch its channel: its title, and under it
 * when it is on and how long is left of it. What is on now is a shade brighter than what is to
 * come and has a bar across it, lined up with the hours, showing how far through it is; what has
 * finished is dimmed, and the one playing is filled in the accent colour. The words stay in view as the guide scrolls past the tile's
 * start. With no programme, the tile says the channel is live without a guide.
 *
 * @param programme - What is on, or nothing where the guide doesn't know.
 * @param left - Where the tile starts along the row, in pixels.
 * @param width - How wide the tile is, in pixels.
 * @param now - The time now, in milliseconds.
 * @param isPlaying - Whether this is what is playing.
 * @param meta - The line under the title.
 * @param label - The title, or what is said in place of one.
 * @param onPress - Told the tile was pressed.
 */
const GuideProgrammeBlock = ({
  programme,
  left,
  width,
  now,
  isPlaying,
  meta,
  label,
  onPress,
}: GuideProgrammeBlockProps) => {
  const isOn = programme === null || (programme.startsAt <= now && now < programme.endsAt);
  const isOver = programme !== null && programme.endsAt <= now;
  const through =
    programme === null || !isOn
      ? 0
      : (now - programme.startsAt) / Math.max(programme.endsAt - programme.startsAt, 1);

  const stuck = {
    left: `${(GUIDE_SIZES.inset + GUIDE_SIZES.channel + GUIDE_SIZES.gap).toString()}px`,
  };

  return (
    <div
      data-playing={isPlaying ? '' : undefined}
      data-on={isOn && !isPlaying ? '' : undefined}
      data-over={isOver ? '' : undefined}
      className="group/programme absolute inset-y-0 flex min-w-0 flex-col items-start justify-center gap-1.5 overflow-clip rounded-[calc(44px*var(--round))] bg-wash text-text [box-shadow:var(--guide-edge)] [transition:background-color_0.2s_ease,opacity_0.2s_ease] has-[button:hover]:bg-wash-hover data-on:bg-wash-hover data-on:has-[button:hover]:bg-[color-mix(in_oklab,var(--color-text)_20%,transparent)] data-over:opacity-50 data-playing:bg-accent data-playing:text-(--guide-on-accent) data-playing:[box-shadow:var(--guide-playing-shadow)] data-playing:[color-scheme:dark] data-playing:has-[button:hover]:bg-accent motion-reduce:transition-none"
      style={{ left: `${left.toString()}px`, width: `${width.toString()}px` }}
    >
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={[label, meta].filter(Boolean).join(', ')}
        onClick={onPress}
        className="absolute inset-0 z-0 rounded-[calc(44px*var(--round))]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none sticky max-w-full min-w-0 truncate px-4 text-[15px] leading-5 font-medium group-data-playing/programme:font-semibold"
        style={stuck}
      >
        {label}
      </span>
      {programme !== null && isOn ? (
        <span aria-hidden="true" className="pointer-events-none w-full px-4">
          <Progress label={label} value={through * 100} max={100} thin full />
        </span>
      ) : null}
      {meta === '' ? null : (
        <span
          aria-hidden="true"
          className="pointer-events-none sticky max-w-full min-w-0 truncate px-4 text-xs text-muted tabular-nums group-data-playing/programme:text-(--guide-on-accent-soft)"
          style={stuck}
        >
          {meta}
        </span>
      )}
    </div>
  );
};
GuideProgrammeBlock.displayName = 'GuideProgrammeBlock';

export { GuideProgrammeBlock };
