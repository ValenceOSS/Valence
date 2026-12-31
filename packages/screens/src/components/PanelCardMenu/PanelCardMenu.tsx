import { ChevronDown as ChevronDownIcon } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import type { PanelCardMenuProps } from "@ValenceScreens/components/PanelCardMenu/PanelCardMenu.types";
import { t } from "@ValenceI18n/t";

/**
 * The things that can be done to a whole card, gathered behind one control in its corner that says
 * Actions in words. A row of a table opens its menu from three dots; a card says what its menu is,
 * so the two never read as the same kind of control.
 *
 * @param label - What the menu acts on, read out to anybody who cannot see it.
 * @param groups - The actions, grouped as the menu should show them.
 * @param size - How big the control is drawn, to sit level with what is beside it.
 */
const PanelCardMenu = ({ label, groups, size = "xs" }: PanelCardMenuProps) => (
  <GroupedMenu label={label} groups={groups} variant="secondary" size={size}>
    {t("common.actions")}
    <Icon of={ChevronDownIcon} size={14} />
  </GroupedMenu>
);

PanelCardMenu.displayName = "PanelCardMenu";

export { PanelCardMenu };
