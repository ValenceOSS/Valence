import {
  PanelLeft,
  PanelLeftClose,
  PanelLeftCloseDashed,
  PanelLeftOpen,
  PanelLeftOpenDashed,
} from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { SidebarToggleProps } from "@ValenceLabs/core/components/SidebarToggle/SidebarToggle.types";

const FADES =
  "absolute inset-0 m-auto transition-[opacity,scale] duration-150 ease-(--ease-out) motion-reduce:transition-none";

/**
 * Opens or closes a sidebar, its panel turning to say which way it will go once the pointer rests on
 * it and dashing while it is pressed.
 *
 * @param isOpen - Whether the sidebar is open.
 * @param label - What it is called.
 * @param onToggle - Opens or closes the sidebar.
 */
const SidebarToggle = ({ isOpen, label, onToggle }: SidebarToggleProps) => (
  <Button
    variant="ghost"
    size="sm"
    label={label}
    aria-label={label}
    aria-expanded={isOpen}
    onClick={onToggle}
    className="group/toggle relative w-(--h) px-0"
  >
    <Icon
      of={PanelLeft}
      size={17}
      className={cn(FADES, "group-hover/toggle:scale-90 group-hover/toggle:opacity-0")}
    />
    <Icon
      of={isOpen ? PanelLeftClose : PanelLeftOpen}
      size={17}
      className={cn(
        FADES,
        "scale-90 opacity-0 group-hover/toggle:scale-100 group-hover/toggle:opacity-100",
        "group-active/toggle:opacity-0",
      )}
    />
    <Icon
      of={isOpen ? PanelLeftCloseDashed : PanelLeftOpenDashed}
      size={17}
      className={cn(FADES, "opacity-0 group-active/toggle:opacity-100")}
    />
  </Button>
);

SidebarToggle.displayName = "SidebarToggle";

export { SidebarToggle };
