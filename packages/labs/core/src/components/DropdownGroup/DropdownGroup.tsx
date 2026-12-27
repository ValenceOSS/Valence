import { Menu } from '@base-ui/react/menu';
import type { ReactNode } from 'react';
import { cn } from '@ValenceLabs/core/functions/cn';
import { dropdownCardStyles } from '@ValenceLabs/core/components/Dropdown/dropdownCardStyles';
import { dropdownGroupLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownGroupLabelStyles';

/**
 * Items of a menu gathered under an optional heading: plain, standing in a card of their own with
 * a fine rule between them, or loose, spaced from the group above as a card is but with no card,
 * for a control such as a row of segments.
 */
const DropdownGroup = ({
  label,
  look = 'plain',
  children,
}: {
  label?: string | undefined;
  look?: 'plain' | 'card' | 'loose' | undefined;
  children: ReactNode;
}) => (
  <Menu.Group
    data-look={look}
    className={
      look === 'plain' ? undefined : 'mx-[3px] not-first:mt-2.5 [&:nth-last-child(2)]:mb-[3px]'
    }
  >
    {label ? (
      <Menu.GroupLabel
        className={cn(
          dropdownGroupLabelStyles(),
          look === 'plain' ? '' : 'pt-0 pb-1.5 text-[11px] font-medium tracking-wider uppercase',
        )}
      >
        {label}
      </Menu.GroupLabel>
    ) : null}
    {look === 'card' ? <div className={dropdownCardStyles()}>{children}</div> : children}
  </Menu.Group>
);
DropdownGroup.displayName = 'DropdownGroup';

export { DropdownGroup };
