import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { FramedPicture } from '@ValenceLabs/core/components/FramedPicture/FramedPicture';
import type { TimelineShowCellProps } from '@ValenceLabs/core/components/ReleaseTimeline/ReleaseTimeline.types';

/**
 * One show at the side of a release timeline, pressed to open it: its poster, its title, what is
 * coming of it under that, and where it stands.
 *
 * @param row - The show.
 * @param onPress - Told it was pressed.
 */
const TimelineShowCell = ({ row, onPress }: TimelineShowCellProps) => (
  <div className="group/show relative flex h-full items-center gap-3 rounded-[calc(24px*var(--round))] pe-2 ps-1.5 text-text [transition:background-color_0.2s_ease] group-hover/row:bg-wash-hover motion-reduce:transition-none">
    <Button
      variant="plain"
      morph={false}
      tooltip={false}
      aria-label={[row.title, row.detail, row.state?.label].filter(Boolean).join(', ')}
      onClick={onPress}
      className="absolute inset-0 z-0 rounded-[calc(24px*var(--round))]"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none relative block w-7 shrink-0 overflow-hidden rounded-[calc(20px*var(--round))] bg-wash"
    >
      {row.poster === null || row.poster === undefined ? (
        <span className="block aspect-[2/3]" />
      ) : (
        <FramedPicture src={row.poster} frame={null} aspect={2 / 3} />
      )}
    </span>
    <span aria-hidden="true" className="pointer-events-none flex min-w-0 flex-1 flex-col">
      <span className="truncate text-[13px] leading-5 font-medium">{row.title}</span>
      {row.detail === undefined ? null : (
        <span className="truncate text-[11px] text-muted">{row.detail}</span>
      )}
    </span>
    {row.state === undefined ? null : (
      <span aria-hidden="true" className="pointer-events-none flex shrink-0 items-center">
        <Badge size="xs" soft tone={row.state.tone}>
          {row.state.label}
        </Badge>
      </span>
    )}
  </div>
);
TimelineShowCell.displayName = 'TimelineShowCell';

export { TimelineShowCell };
