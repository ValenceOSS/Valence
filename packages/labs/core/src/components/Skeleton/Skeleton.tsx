import type { SkeletonProps } from './Skeleton.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import './skeleton.css';
import { skeletonStyles } from './skeletonStyles';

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
  if (shape === 'text') {
    return (
      <span {...named} className={cn('grid w-full', className)} style={{ width }}>
        {Array.from({ length: Math.max(1, lines) }, (_, at) => (
          <span key={at} className="flex h-lh items-center">
            <span
              className={cn(
                skeletonStyles({ shape: 'text' }),
                at > 0 && at === lines - 1 && 'w-[62%]',
              )}
              data-shape="text"
            />
          </span>
        ))}
      </span>
    );
  }
  return (
    <span
      {...named}
      className={cn(skeletonStyles({ shape }), className)}
      data-shape={shape}
      style={{ width, height }}
    />
  );
};
Skeleton.displayName = 'Skeleton';

export { Skeleton };
