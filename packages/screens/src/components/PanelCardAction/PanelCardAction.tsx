import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { PanelCardActionProps } from "@ValenceScreens/components/PanelCardAction/PanelCardAction.types";

/**
 * A small control in the corner of a card, so no card draws its own.
 *
 * @param children - What the control says.
 * @param icon - The icon drawn beside the words.
 * @param onClick - Called when it is pressed.
 * @param isLoading - Whether the work it started is still under way.
 * @param isDisabled - Whether it cannot be pressed.
 */
const PanelCardAction = ({
  children,
  icon,
  onClick,
  isLoading = false,
  isDisabled = false,
}: PanelCardActionProps) => (
  <Button
    variant="secondary"
    size="xs"
    icon={icon}
    morph={false}
    loading={isLoading}
    disabled={isDisabled}
    onClick={onClick}
  >
    {children}
  </Button>
);

PanelCardAction.displayName = "PanelCardAction";

export { PanelCardAction };
