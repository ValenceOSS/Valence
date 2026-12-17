import type { SpinnerProps } from './Spinner.types';
import './spinner.css';

const CHECK = 'M7.5 12.25 10.5 15.25 16.75 8.75';
const CROSS = 'M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5';
const MINUS = 'M8 12h8';

/** Shows that something is happening, filling round as it goes where that's known, and settles into a tick, a cross or a dash when it ends. */
const Spinner = ({
  label,
  size = 'md',
  status = 'running',
  progress,
  center,
  className,
}: SpinnerProps) => {
  const known = status === 'running' && progress !== undefined && Number.isFinite(progress);
  const amount = known ? Math.min(1, Math.max(0, progress)) : undefined;
  const ring = (
    <span
      className={['v-spinner', className].filter(Boolean).join(' ')}
      data-size={size}
      data-status={status}
      data-known={known ? '' : undefined}
      role={known ? 'progressbar' : 'status'}
      aria-label={label}
      aria-valuemin={known ? 0 : undefined}
      aria-valuemax={known ? 100 : undefined}
      aria-valuenow={amount === undefined ? undefined : Math.round(amount * 100)}
      ref={(el) => {
        if (el !== null) el.style.setProperty('--amount', String(amount ?? 0));
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle className="v-spinner-track" cx="12" cy="12" r="10" />
        <g className="v-spinner-turn">
          <circle className="v-spinner-arc" cx="12" cy="12" r="10" pathLength="1" />
        </g>
        <path className="v-spinner-glyph" data-glyph="done" d={CHECK} pathLength="1" />
        <path className="v-spinner-glyph" data-glyph="failed" d={CROSS} pathLength="1" />
        <path className="v-spinner-glyph" data-glyph="cancelled" d={MINUS} pathLength="1" />
      </svg>
    </span>
  );
  return center === undefined ? (
    ring
  ) : (
    <div className="v-spinner-center" data-center={center}>
      {ring}
    </div>
  );
};
Spinner.displayName = 'Spinner';

export { Spinner };
