import { cn } from '@ValenceLabs/core/functions/cn';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import type { AvatarCountProps } from '@ValenceLabs/core/components/Avatar/Avatar.types';
import { avatarStyles } from '@ValenceLabs/core/components/Avatar/avatarStyles';

/** How many more there are than a row of faces draws, as a circle of the same size at its end, named on hover. */
const AvatarCount = ({ count, label, size = 'md', shape = 'round' }: AvatarCountProps) => (
  <Tooltip label={label}>
    <span
      className={cn(avatarStyles({ size, shape, count: true }))}
      data-size={size}
      data-shape={shape}
      role="img"
      aria-label={label}
    >
      <span className="tabular-nums" aria-hidden="true">
        +{count}
      </span>
    </span>
  </Tooltip>
);
AvatarCount.displayName = 'AvatarCount';

export { AvatarCount };
