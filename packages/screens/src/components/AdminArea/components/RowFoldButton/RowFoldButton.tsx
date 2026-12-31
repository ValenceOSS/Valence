import { ChevronRight as ChevronRightIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { RowFoldButtonProps } from "@ValenceScreens/components/AdminArea/components/RowFoldButton/RowFoldButton.types";

/**
 * The chevron at the start of a table row with rows beneath it, turning down while they show.
 *
 * @param label - What pressing it does, for whoever cannot see the chevron.
 * @param isOpen - Whether the rows beneath are showing.
 * @param onToggle - Called to open or fold the rows beneath.
 */
const RowFoldButton = ({ label, isOpen, onToggle }: RowFoldButtonProps) => (
  <Button
    variant="ghost"
    size="xs"
    aria-label={label}
    tooltip={false}
    aria-expanded={isOpen}
    onClick={(event) => {
      event.stopPropagation();
      onToggle();
    }}
    className="w-(--h) shrink-0 px-0"
  >
    <Icon
      of={ChevronRightIcon}
      size={15}
      className={cn(
        "transition-transform duration-150 ease-[var(--ease-out)]",
        "motion-reduce:transition-none",
        isOpen ? "rotate-90" : "",
      )}
    />
  </Button>
);

RowFoldButton.displayName = "RowFoldButton";

export { RowFoldButton };
