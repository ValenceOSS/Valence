import { TooltipGroup } from '../Tooltip/TooltipGroup';
import type { AvatarGroupProps } from './Avatar.types';
import './avatar.css';

/** A row of overlapping faces read as one thing, where moving along it swaps each name in at once rather than waiting again. */
const AvatarGroup = ({ children, label, size = 'md', className }: AvatarGroupProps) => (
  <TooltipGroup>
    <div className={['v-avatar-group', className].filter(Boolean).join(' ')} data-size={size} role="group" aria-label={label}>{children}</div>
  </TooltipGroup>
);
AvatarGroup.displayName = 'AvatarGroup';

export { AvatarGroup };
