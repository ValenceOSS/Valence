import {
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock,
  Info,
  TriangleAlert,
} from '@keyline-icons/react/fill';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import type { BadgeProps, BadgeTone } from './Badge.types';
import './badge.css';

const MARKS: Partial<Record<BadgeTone, Glyph>> = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
  info: Info,
  pending: Clock,
  ended: CircleMinus,
};

/** States one small fact beside what it's about, a status saying itself in both its colour and its mark, or only its mark when given a label instead of words. */
const Badge = ({
  children,
  tone = 'quiet',
  soft = false,
  colour,
  icon,
  label,
  size = 'sm',
  workingLabel = 'In progress',
  shine = false,
  className,
}: BadgeProps) => {
  const custom = colour !== undefined;
  const Mark = icon === null ? undefined : (icon ?? (custom ? undefined : MARKS[tone]));
  const working = tone === 'working' && !custom;
  const markOnly = children === undefined || children === null;
  return (
    <span
      className={['v-badge', className].filter(Boolean).join(' ')}
      data-tone={custom ? 'custom' : tone}
      data-size={size}
      data-soft={soft || custom ? '' : undefined}
      data-mark-only={markOnly ? '' : undefined}
      data-shine={shine ? '' : undefined}
      ref={(el) => {
        if (el !== null && colour !== undefined) el.style.setProperty('--tone', colour);
      }}
      role={markOnly && label !== undefined ? 'img' : undefined}
      aria-label={markOnly ? label : undefined}
      aria-hidden={markOnly && label === undefined ? true : undefined}
    >
      {tone === 'dashed' && !custom ? (
        <svg className="v-dash" aria-hidden="true">
          <rect />
        </svg>
      ) : null}
      {markOnly ? null : <span className="v-badge-words">{children}</span>}
      {working ? (
        <Spinner
          className="v-badge-spin"
          size="xs"
          label={markOnly ? (label ?? workingLabel) : workingLabel}
        />
      ) : Mark === undefined ? null : (
        <Mark className="v-badge-mark" aria-hidden="true" />
      )}
    </span>
  );
};
Badge.displayName = 'Badge';

export { Badge };
