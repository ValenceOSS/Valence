import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import type {
  MenuChoice,
  MenuGroup,
} from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';

/**
 * The choices of a menu in their groups, each with its own picture, a line beneath it where it
 * says more, and the look of one that cannot be undone where it is. A group with nothing in it is
 * left out, and a lone unnamed group is drawn without a group around it.
 *
 * @param groups - The choices, group by group.
 */
const GroupedMenuItems = ({ groups }: { groups: readonly MenuGroup[] }) => {
  const choice = (item: MenuChoice) => (
    <DropdownItem
      key={item.id}
      icon={item.icon}
      current={item.isCurrent === true}
      disabled={item.isDisabled === true}
      closeOnClick={item.keepsOpen !== true}
      {...(item.isDestructive === true ? { tone: 'error' as const } : {})}
      onClick={item.onChoose}
    >
      {item.detail === undefined ? (
        item.label
      ) : (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{item.label}</span>
          <span className="truncate text-xs text-muted">{item.detail}</span>
        </span>
      )}
    </DropdownItem>
  );
  const shown = groups.filter((group) => group.items.length > 0);

  return shown.map((group, at) =>
    group.name === undefined && shown.length === 1 ? (
      group.items.map(choice)
    ) : (
      <DropdownGroup key={group.name ?? at} label={group.name}>
        {group.items.map(choice)}
      </DropdownGroup>
    ),
  );
};

GroupedMenuItems.displayName = 'GroupedMenuItems';

export { GroupedMenuItems };
