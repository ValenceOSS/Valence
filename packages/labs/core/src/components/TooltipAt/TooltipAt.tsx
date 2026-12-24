import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { TooltipAtProps } from '@ValenceLabs/core/components/Tooltip/Tooltip.types';
import { TooltipFace } from '@ValenceLabs/core/components/Tooltip/components/TooltipFace/TooltipFace';
import { tooltipPanelStyles } from '@ValenceLabs/core/components/Tooltip/tooltipPanelStyles';
import { tooltipPositionerStyles } from '@ValenceLabs/core/components/Tooltip/tooltipPositionerStyles';
import { tooltipStyles } from '@ValenceLabs/core/components/Tooltip/tooltipStyles';
import { usePortalContainer } from '@ValenceLabs/core/functions/usePortalContainer';

/** A tooltip pinned to a point inside an element rather than to a control, such as the reading under the pointer on a chart: our tooltip's chip for a word or two, or the popover's panel for several rows. */
const TooltipAt = ({
  at,
  label,
  detail,
  children,
  look = 'tooltip',
  side = 'top',
  offset = 12,
}: TooltipAtProps) => {
  const home = usePortalContainer();
  const within = at?.within;
  const x = at?.x ?? 0;
  const y = at?.y ?? 0;
  const anchor = {
    getBoundingClientRect: () => {
      const box = within?.current?.getBoundingClientRect();
      return new DOMRect((box?.left ?? 0) + x, (box?.top ?? 0) + y, 0, 0);
    },
  };
  return (
    <BaseTooltip.Root open={at !== null} disableHoverablePopup>
      <BaseTooltip.Portal container={home}>
        <BaseTooltip.Positioner
          className={tooltipPositionerStyles({ grouped: false })}
          anchor={anchor}
          side={side}
          sideOffset={offset}
          collisionPadding={8}
        >
          <BaseTooltip.Popup
            className={look === 'panel' ? tooltipPanelStyles() : tooltipStyles({ grouped: false })}
          >
            {children ?? <TooltipFace label={label ?? ''} detail={detail} />}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
};
TooltipAt.displayName = 'TooltipAt';

export { TooltipAt };
