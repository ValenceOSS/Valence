import { Skeleton } from '@ValenceUI/Skeleton';
import { cn } from '@ValenceUI/cn';
import { leastCardWidth } from '@ValenceScreens/library/leastCardWidth';
import type { MediaGridSkeletonProps } from './MediaGridSkeleton.types';

const CARDS = Array.from({ length: 24 }, (_, index) => index);

/**
 * Holds the shape of a grid of cards while what fills it is still on its way: as many columns as
 * the grid itself will draw at the size chosen, each card its cover and two lines of caption, so
 * the page neither sits empty nor jumps when the cards arrive.
 *
 * @param size - How large the cards were chosen.
 * @param shape - Whether the cards stand as posters or lie wide.
 * @param label - What is on its way, read out to anybody who cannot see the shapes.
 */
const MediaGridSkeleton = ({ size, shape, label }: MediaGridSkeletonProps) => (
  <div
    role="status"
    aria-label={label}
    className="grid gap-4"
    style={{
      gridTemplateColumns: `repeat(auto-fill, minmax(${leastCardWidth(shape, size).toString()}px, 1fr))`,
    }}
  >
    {CARDS.map((card) => (
      <div key={card} aria-hidden className="flex flex-col gap-2">
        <Skeleton
          shape="card"
          className={cn('w-full', shape === 'poster' ? 'aspect-[2/3]' : 'aspect-video')}
        />
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    ))}
  </div>
);

MediaGridSkeleton.displayName = 'MediaGridSkeleton';

export { MediaGridSkeleton };
