import { MoreHorizontal as MoreHorizontalIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { GroupedMenuItems } from "@ValenceScreens/components/GroupedMenu/components/GroupedMenuItems/GroupedMenuItems";
import type { GroupedMenuProps } from "@ValenceScreens/components/GroupedMenu/GroupedMenu.types";

/**
 * A button that opens a menu of choices in named groups, which cannot be pressed while it has none.
 *
 * @param label - What the button is called where it shows only a picture, and what its menu is.
 * @param groups - The choices, group by group; an empty group is left out.
 * @param icon - The button's picture, three dots where it has no words.
 * @param align - Which edge of the button the menu lines up with.
 * @param children - Words on the button.
 */
const GroupedMenu = ({
  label,
  groups,
  icon,
  align = "end",
  variant = "ghost",
  size = "sm",
  shape,
  shadow,
  disabled,
  onOpenChange,
  children,
  className,
}: GroupedMenuProps) => {
  const shown = groups.filter((group) => group.items.length > 0);

  return (
    <Button
      variant={variant}
      size={size}
      shape={shape}
      shadow={shadow}
      icon={icon ?? (children === undefined ? MoreHorizontalIcon : undefined)}
      disabled={disabled === true || shown.length === 0}
      className={className}
      {...(children === undefined ? { label } : { "aria-label": label })}
    >
      {children}
      <ButtonMenu align={align} {...(onOpenChange === undefined ? {} : { onOpenChange })}>
        <GroupedMenuItems groups={shown} />
      </ButtonMenu>
    </Button>
  );
};

GroupedMenu.displayName = "GroupedMenu";

export { GroupedMenu };
