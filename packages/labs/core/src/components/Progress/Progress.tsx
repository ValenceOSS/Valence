import { Progress as BaseProgress } from '@base-ui/react/progress';
import type { ProgressProps } from './Progress.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import './progress.css';
import { progressFillStyles } from './progressFillStyles';
import { progressRestStyles } from './progressRestStyles';
import { progressStyles } from './progressStyles';
import { progressTrackStyles } from './progressTrackStyles';

/** Shows how far through long-running work something is, or slides along the track while the total isn't known yet. */
const Progress = ({
  shape = 'bar',
  label,
  value,
  max = 100,
  tone = 'primary',
  thin = false,
  full = false,
  showLabel = false,
  showValue = false,
  detail,
  className,
}: ProgressProps) => {
  const known = value !== null;
  const complete = value !== null && value >= max;
  const wide = full || showLabel || detail !== undefined;
  return (
    <BaseProgress.Root
      value={value}
      max={max}
      aria-label={showLabel ? undefined : label}
      className={cn(progressStyles({ tone, shape, full: wide }), className)}
      data-tone={tone}
      data-shape={shape}
      data-thin={thin ? '' : undefined}
      data-full={wide ? '' : undefined}
    >
      {showLabel || showValue ? (
        <div className="flex items-baseline justify-between gap-3 text-[13px] leading-[18px]">
          {showLabel ? (
            <BaseProgress.Label className="min-w-0 truncate font-medium text-text">
              {label}
            </BaseProgress.Label>
          ) : null}
          {showValue && value !== null ? (
            <BaseProgress.Value className="ms-auto text-muted tabular-nums" />
          ) : null}
        </div>
      ) : null}
      <BaseProgress.Track className={cn(progressTrackStyles({ shape, thin }))}>
        <BaseProgress.Indicator className={cn(progressFillStyles({ shape, known }))} />
        {shape === 'bar' ? null : (
          <span className={cn(progressRestStyles({ thin, gone: complete || !known }))} />
        )}
      </BaseProgress.Track>
      {detail === undefined ? null : <div className="text-xs leading-4 text-muted">{detail}</div>}
    </BaseProgress.Root>
  );
};
Progress.displayName = 'Progress';

export { Progress };
