import { Tooltip } from '../Tooltip/Tooltip';
import type { AvatarCountProps } from './Avatar.types';
import './avatar.css';

/** How many more there are than a row of faces draws, as a circle of the same size at its end, named on hover. */
const AvatarCount = ({ count, label, size = 'md', shape = 'round' }: AvatarCountProps) => (
  <Tooltip label={label}>
    <span className="v-avatar v-avatar-count" data-size={size} data-shape={shape} role="img" aria-label={label}>
      <span className="v-avatar-initials" aria-hidden="true">+{count}</span>
    </span>
  </Tooltip>
);
AvatarCount.displayName = 'AvatarCount';

export { AvatarCount };
