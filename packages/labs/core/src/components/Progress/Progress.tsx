import { Progress as BaseProgress } from '@base-ui/react/progress';
import type { ProgressProps } from './Progress.types';
import './progress.css';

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
}: ProgressProps) => (
  <BaseProgress.Root
    value={value}
    max={max}
    aria-label={showLabel ? undefined : label}
    className={['v-progress', className].filter(Boolean).join(' ')}
    data-tone={tone}
    data-shape={shape}
    data-thin={thin ? '' : undefined}
    data-full={full || showLabel || detail !== undefined ? '' : undefined}
  >
    {showLabel || showValue ? (
      <div className="v-progress-head">
        {showLabel ? (
          <BaseProgress.Label className="v-progress-label">{label}</BaseProgress.Label>
        ) : null}
        {showValue && value !== null ? <BaseProgress.Value className="v-progress-value" /> : null}
      </div>
    ) : null}
    <BaseProgress.Track className="v-progress-track">
      <BaseProgress.Indicator className="v-progress-fill" />
      {shape === 'bar' ? null : <span className="v-progress-rest" />}
    </BaseProgress.Track>
    {detail === undefined ? null : <div className="v-progress-detail">{detail}</div>}
  </BaseProgress.Root>
);
Progress.displayName = 'Progress';

export { Progress };
