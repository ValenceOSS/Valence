import type { SkeletonProps } from './Skeleton.types';
import './skeleton.css';

/** Holds the space something will take while it's still being fetched, so the page settles into place instead of jumping as each part lands. */
const Skeleton = ({
  label,
  shape = 'card',
  width,
  height,
  lines = 1,
  className,
}: SkeletonProps) => {
  const named =
    label === undefined ? { 'aria-hidden': true } : { role: 'status', 'aria-label': label };
  const classes = ['v-skeleton', className].filter(Boolean).join(' ');
  if (shape === 'text') {
    return (
      <span
        {...named}
        className={['v-skeleton-lines', className].filter(Boolean).join(' ')}
        style={{ width }}
      >
        {Array.from({ length: Math.max(1, lines) }, (_, at) => (
          <span
            key={at}
            className="v-skeleton-line"
            data-last={at > 0 && at === lines - 1 ? '' : undefined}
          >
            <span className="v-skeleton" data-shape="text" />
          </span>
        ))}
      </span>
    );
  }
  return <span {...named} className={classes} data-shape={shape} style={{ width, height }} />;
};
Skeleton.displayName = 'Skeleton';

export { Skeleton };
