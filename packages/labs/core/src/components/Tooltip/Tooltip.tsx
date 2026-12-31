import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { TooltipProps } from "@ValenceLabs/core/components/Tooltip/Tooltip.types";
import { TooltipFace } from "@ValenceLabs/core/components/Tooltip/components/TooltipFace/TooltipFace";
import { useTooltipGroup } from "@ValenceLabs/core/components/Tooltip/useTooltipGroup";
import { tooltipArrowStyles } from "@ValenceLabs/core/components/Tooltip/tooltipArrowStyles";
import { tooltipPositionerStyles } from "@ValenceLabs/core/components/Tooltip/tooltipPositionerStyles";
import { tooltipStyles } from "@ValenceLabs/core/components/Tooltip/tooltipStyles";
import { usePortalContainer } from "@ValenceLabs/core/functions/usePortalContainer";

/** Names a control for the pointer that has stopped on it, in a chip of the page's colours turned over that grows from the edge nearest the control. */
const Tooltip = ({
  label,
  detail,
  keys,
  children,
  side = "top",
  disabled = false,
  open,
  delay = 250,
  arrow = false,
}: TooltipProps) => {
  const home = usePortalContainer();
  const group = useTooltipGroup();
  if (disabled) return children;
  if (group !== null) {
    return (
      <BaseTooltip.Trigger
        handle={group.handle}
        payload={{ label, detail, keys }}
        delay={group.delay}
        closeDelay={0}
        render={children}
      />
    );
  }
  return (
    <BaseTooltip.Root open={open} disableHoverablePopup>
      <BaseTooltip.Trigger delay={delay} closeDelay={0} render={children} />
      <BaseTooltip.Portal container={home}>
        <BaseTooltip.Positioner
          className={tooltipPositionerStyles({ grouped: false })}
          side={side}
          sideOffset={arrow ? 10 : 8}
          collisionPadding={8}
        >
          <BaseTooltip.Popup
            data-slot="tooltip-content"
            className={tooltipStyles({ grouped: false })}
            data-arrow={arrow || undefined}
          >
            {arrow ? <BaseTooltip.Arrow className={tooltipArrowStyles()} /> : null}
            <TooltipFace label={label} detail={detail} keys={keys} />
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
};
Tooltip.displayName = "Tooltip";

export { Tooltip };
