import { TooltipGroup } from '@ValenceLabs/core/components/TooltipGroup/TooltipGroup';
import type { AvatarGroupProps } from '@ValenceLabs/core/components/Avatar/Avatar.types';
import { cn } from '@ValenceLabs/core/functions/cn';

/** A row of overlapping faces read as one thing, where moving along it swaps each name in at once rather than waiting again. */
const AvatarGroup = ({ children, label, size = 'md', className }: AvatarGroupProps) => (
  <TooltipGroup>
    <div
      className={cn(
        'v-avatar-group isolate inline-flex items-center [--spread:12px] [&>*]:[box-shadow:0_0_0_2px_var(--ring,var(--color-surface))] [&>*]:[transition:transform_0.3s_var(--ease-out)] motion-reduce:[&>*]:[transition:none] pointer-fine:[&>*:hover~*]:[transform:translateX(var(--spread))] [&>*+*]:ms-[calc(var(--gap,-8px))] data-[size=xs]:[--gap:-5px] data-[size=xs]:[--spread:8px] data-[size=sm]:[--gap:-6px] data-[size=sm]:[--spread:10px] data-[size=lg]:[--gap:-10px] data-[size=lg]:[--spread:14px] data-[size=xl]:[--gap:-16px] data-[size=xl]:[--spread:20px]',
        className,
      )}
      data-size={size}
      role="group"
      aria-label={label}
    >
      {children}
    </div>
  </TooltipGroup>
);
AvatarGroup.displayName = 'AvatarGroup';

export { AvatarGroup };
